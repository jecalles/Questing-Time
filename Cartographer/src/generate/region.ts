/**
 * Squishnestashire — the farm country the City sits in.
 *
 * The City has no walls and no border, so this is not a second map: it is the
 * same coordinate space carried outward until it reaches the sea. The City's
 * arterials become country lanes, its density falloff keeps going as farmland
 * thinning out, and the river it straddles rises on the boggy moor in the south
 * and ends in an estuary on the one northern coast. West-northwest are the
 * mountains, and the Sharp Forest a long way past them: off the map.
 */

import type { Feature, RegionSpec, Vec2, Waypoint } from '../types'
import { makeRng, type Rng } from './rng'
import { centroid, dist, pointInPolygon, polyArea, polygonArea, spline, thicken } from './geometry'
import { makeRoughen } from './rough'
import {
  farmlandShape, lakeShape, moorShape, rangeDepth, rangePeaks, shallowsBand, type Coast,
} from './terrain'
import { populate, settlementBuildings, type Settlement } from './settlements'
import { makeLand, plantWood, scatterWoods } from './land'
import type { Relief } from './relief'
import { buildTributaries, crossingPoints, type Stream } from './hydrology'
import { buildRail, buildRailLines, type RailNetwork } from './rail'
import { subdivide } from './buildings'
import { subtractAll } from './clip'

/** Zoom bands, as multiples of the fitted *city* view. */
export const REGION_LOD = {
  /** Roofs of 20 m are meaningless when the whole Shire is on screen. */
  settlement: 0.35,
  canopy: 0.02,
  /** Below this, roads and streams are drawn as lines rather than corridors. */
  corridors: 0.3,
} as const

/** Target field size. Forty hectares — a large arable block, and half as many
 *  polygons to push around while panning. */
const FIELD_AREA = 400_000

/**
 * What is growing — and it follows the ground. Deep loam carries arable; thin
 * soil carries stock. Splitting the palette this way is what makes the land
 * quality field visible instead of merely statistical.
 */
const ARABLE = [
  'crop:cereal', 'crop:cereal', 'crop:ploughed', 'crop:roots', 'crop:stubble',
  'crop:young', 'crop:hay',
]
const GRAZING = [
  'crop:pasture', 'crop:pasture', 'crop:pasture', 'crop:fallow', 'crop:hay',
  'crop:young',
]

const ROUGH = {
  farmland: { amp: 120, step: 420 },
  forest: { amp: 60, step: 190 },
  field: { amp: 14, step: 70 },
  lane: { amp: 26, step: 130 },
} as const

export interface River {
  line: Vec2[]
  band: Vec2[]
  /** The cut across the neck. Without it the Bend is a peninsula, not an island. */
  neck?: Vec2[]
}

/** Cut a line off where it first runs into the sea. */
function toSea(line: Vec2[], coast: Coast | undefined, overrun = 2): Vec2[] {
  if (!coast) return line
  for (let i = 1; i < line.length; i++) {
    if (pointInPolygon(line[i], coast.sea)) return line.slice(0, Math.min(line.length, i + overrun))
  }
  return line
}

/** Source on the moor, estuary at the sea — widening all the way. */
export function buildRiver(spec: RegionSpec, coast?: Coast): River {
  const control: Vec2[] = [...spec.river.approach]

  if (spec.river.loop) {
    const { at, radius, entry, exit } = spec.river.loop
    const rad = (d: number) => (d * Math.PI) / 180
    // Always the long way round: the short arc between entry and exit is the
    // neck of the meander.
    const shortWay = (((exit - entry) % 360) + 360) % 360
    const sweep = rad(shortWay - 360)
    const steps = 96
    for (let i = 0; i <= steps; i++) {
      const a = rad(entry) + (sweep * i) / steps
      // A closed meander, not a compass circle.
      const r = radius * (1 + Math.sin(a * 3.0) * 0.035 + Math.sin(a * 5.0 + 1.1) * 0.022)
      control.push([at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r])
    }
  }

  control.push(...spec.river.exit)
  const line = toSea(spline(control, 12), coast)

  // Width follows distance travelled, not vertex count: the control points are
  // crowded together in the City, and a width indexed by vertex would do most
  // of its broadening inside the two kilometres where it matters least.
  const along: number[] = [0]
  for (let i = 1; i < line.length; i++) along.push(along[i - 1] + dist(line[i - 1], line[i]))
  const total = along[along.length - 1] || 1

  const { widthAtSource: a, widthAtMouth: b, widthAtCity: c } = spec.river
  // Rivers gain most of their breadth in the last stretch, where the tide
  // reaches. With a width stated for the City, solve the curve to pass through
  // it; otherwise fall back to a curve that merely looks right.
  let power = 2.1
  if (c !== undefined && c > a && c < b) {
    let nearest = 0
    for (let i = 1; i < line.length; i++) {
      if (Math.hypot(line[i][0], line[i][1]) < Math.hypot(line[nearest][0], line[nearest][1])) nearest = i
    }
    const tc = Math.min(0.95, Math.max(0.05, along[nearest] / total))
    power = Math.log((c - a) / (b - a)) / Math.log(tc)
  }
  // `thicken` hands back a fraction by vertex; turn that into a distance.
  const widthAt = (t: number) => {
    const i = Math.min(line.length - 1, Math.max(0, Math.round(t * (line.length - 1))))
    return a + (b - a) * Math.pow(along[i] / total, power)
  }
  const band = thicken(line, widthAt)

  let neck: Vec2[] | undefined
  if (spec.river.loop) {
    const { at, radius, entry, exit } = spec.river.loop
    const rad = (d: number) => (d * Math.PI) / 180
    const p = (deg: number): Vec2 => [
      at[0] + Math.cos(rad(deg)) * radius,
      at[1] + Math.sin(rad(deg)) * radius,
    ]
    // A short channel straight across the gravel, joining the two ends.
    const mid = (entry + exit) / 2
    const bow: Vec2 = [
      at[0] + Math.cos(rad(mid)) * radius * 1.06,
      at[1] + Math.sin(rad(mid)) * radius * 1.06,
    ]
    neck = thicken(spline([p(entry), bow, p(exit)], 14), widthAt(0.42) * 0.8)
  }
  return { line, band, neck }
}

export interface Waters {
  river: River
  streams: Stream[]
  /** Every water body as a filled band — what the City must build around. */
  bands: Vec2[][]
}

/**
 * All the water, built before anything else needs to avoid it.
 *
 * This exists because the City has to carve its fabric around the water while
 * the region has to know where the City's roads leave — a loop that has to be
 * broken somewhere. Water depends on neither, so it goes first.
 */
export function buildWaters(spec: RegionSpec, coast: Coast, rng: Rng): Waters {
  const river = buildRiver(spec, coast)
  // The waters somebody has actually stood beside go where they were described,
  // and count as streams for everything downstream: fields stop at them, roofs
  // keep out of them, and a village may grow at a crossing.
  const authored: Stream[] = spec.streams.map((st) => {
    const line = toSea(spline(st.points, 10), coast)
    return { line, width: st.width, mouth: line[line.length - 1], order: 2, name: st.name }
  })
  const generated = buildTributaries(
    river.line, spec.extent, spec.tributaries, rng.fork('streams'),
    authored.map((st) => st.line),
  ).map((st) => ({ ...st, line: toSea(st.line, coast) }))
  const streams = [...authored, ...generated]
  const bands = [
    river.band,
    ...(river.neck ? [river.neck] : []),
    ...streams.map((st) => thicken(st.line, st.width)),
  ]
  return { river, streams, bands }
}

export interface RegionContext {
  exits: { at: Vec2; heading: number }[]
  coast: Coast
  waters: Waters
  /** The Train Station: where the lines converge in the City. */
  railHub: Vec2 | undefined
  /** A works served by a short spur, if there is one. */
  railWorks: Vec2 | undefined
  /** City landmarks by id, so a line or a road can be authored to pass one. */
  cityPlaces?: Map<string, Vec2>
  cityNames?: Map<string, string>
  /** Shared landform, so City and Shire shade against the same relief. */
  relief: Relief
}

export interface RegionResult {
  features: Feature[]
  stats: Record<string, number>
  coast: Coast
  extent: number
}

const centroidOf = (pts: Vec2[]): Vec2 => [
  pts.reduce((a, p) => a + p[0], 0) / pts.length,
  pts.reduce((a, p) => a + p[1], 0) / pts.length,
]

export function generateRegion(spec: RegionSpec, ctx: RegionContext): RegionResult {
  const rng = makeRng(spec.seed)
  const rough = makeRoughen(rng.fork('ink'), 0.0022)
  const features: Feature[] = []
  const relief = ctx.relief

  // ------------------------------------------------------------------ land --
  const coast = ctx.coast
  // The fork keeps its old name, so the outline and all it shapes are unchanged.
  const moor = moorShape(spec.moor, rng.fork('forest'))
  const lakes = spec.lakes.map((lake) => ({ lake, shore: lakeShape(lake, rng.fork(`lake:${lake.id}`)) }))
  // Mountains and lakes take whatever would have stood on them. Tested after
  // each thing is placed, never while placing it: the scatter draws from one
  // stream, and a candidate refused early moves every one that follows.
  const cleared = (p: Vec2, room = 0): boolean =>
    spec.ranges.some((r) => rangeDepth(p, r) < 1.15 + room) ||
    lakes.some(({ lake }) =>
      Math.hypot((p[0] - lake.at[0]) / lake.size[0], (p[1] - lake.at[1]) / lake.size[1]) < 1.35 + room)

  // Outermost and faintest first, so the tone steps up toward the settled core
  // and the Shire has no edge to it — only a place where it stops being obvious.
  const HALOS: [number, string][] = [
    [1.30, 'farmland-outer'],
    [1.18, 'farmland-mid'],
    [1.08, 'farmland-inner'],
  ]
  for (const [scale, style] of HALOS) {
    for (const piece of farmlandShape(spec, coast, moor, rng.fork(`halo:${style}`), scale)) {
      features.push({
        layer: 'farmland', kind: 'polygon',
        points: rough.ring(piece, ROUGH.farmland.amp * 1.4, ROUGH.farmland.step * 1.5),
        // Unshaded. A ring seventy kilometres across has no slope to speak of,
        // and lighting it from its centroid just tints the whole Shire.
        style,
      })
    }
  }

  const farmland = farmlandShape(spec, coast, moor, rng.fork('farmland'))
  for (const piece of farmland) {
    features.push({
      layer: 'farmland', kind: 'polygon',
      points: rough.ring(piece, ROUGH.farmland.amp, ROUGH.farmland.step),
      style: 'farmland',
    })
  }

  features.push({
    layer: 'farmland', kind: 'polygon',
    // Heath gives out gradually; the fine octave that shaped it is for trees.
    points: moor.filter((_, i) => i % 8 === 0).map((_, i, ring) => {
      const near = [-2, -1, 0, 1, 2].map((k) => ring[(i + k + ring.length) % ring.length])
      return centroidOf(near)
    }),
    style: 'moor',
  })
  for (const range of spec.ranges) {
    for (const peak of rangePeaks(range, rng.fork(`range:${range.id}`))) {
      features.push({ layer: 'peak', kind: 'polygon', points: peak.outline, style: 'peak' })
      features.push({ layer: 'peak', kind: 'polygon', points: peak.shade, style: 'peak-shade' })
      if (peak.snow.length) features.push({ layer: 'peak', kind: 'polygon', points: peak.snow, style: 'peak-snow' })
    }
  }

  // ----------------------------------------------------------------- water --
  features.push({ layer: 'sea', kind: 'polygon', points: coast.sea, style: 'sea' })
  // Depth in bands rather than a smooth gradient. Stepped soundings are the
  // hand-drawn convention, they cost three polygons instead of a shader, and
  // they give the water somewhere to be read as deepening.
  const depths: [number, string][] = [
    [spec.coast.shallows * 2.6, 'shelf'],
    [spec.coast.shallows * 1.5, 'shallows'],
    [spec.coast.shallows * 0.55, 'shore'],
  ]
  for (const [width, style] of depths) {
    for (const band of shallowsBand(coast, width)) {
      features.push({ layer: 'shallows', kind: 'polygon', points: band, style })
    }
  }
  features.push({
    layer: 'water', kind: 'polygon', points: ctx.waters.river.band,
    style: 'water', name: spec.river.name,
  })
  // The Squish is a brook upstream; give it a line to be seen by.
  features.push({
    layer: 'waterline', kind: 'polyline', points: ctx.waters.river.line, style: 'riverline',
  })
  if (ctx.waters.river.neck) {
    features.push({ layer: 'water', kind: 'polygon', points: ctx.waters.river.neck, style: 'water' })
  }

  // ------------------------------------------------------- water and woods --
  const land = makeLand(rng.fork('land'))
  const { streams } = ctx.waters
  // Water is drawn at every zoom, as both a line and a band.
  //
  // Handing over from one to the other at a threshold looked reasonable and was
  // not: a 13 m brook's band is well under a pixel wide until you are deep into
  // the City, so just above the handover the smaller waterways simply went
  // missing. Drawing both always costs one extra thin stroke per stream — the
  // line keeps a brook visible when its band has collapsed to nothing, and
  // disappears under the band as soon as the band is wide enough to cover it.
  for (const st of streams) {
    features.push({ layer: 'waterline', kind: 'polyline', points: st.line, style: 'waterline' })
    features.push({
      layer: 'water', kind: 'polygon',
      points: rough.ring(thicken(st.line, st.width), ROUGH.field.amp, ROUGH.field.step),
      style: 'water',
    })
  }
  for (const { shore } of lakes) {
    features.push({ layer: 'water', kind: 'polygon', points: shore, style: 'lake' })
  }
  const crossings = crossingPoints(streams, 2600, rng.fork('fords'))

  const nearWater = (p: Vec2) => streams.some((st) => st.line.some((q) => dist(q, p) < 700))
  // Authored woods first, so the scattered ones keep off them. Each has its own
  // stream, so moving one grove leaves the others and the scatter as they were.
  const groves = spec.groves.map((g) => ({ g, wood: plantWood(g.at, g.radius, rng.fork(`grove:${g.id}`)) }))
  const nearGrove = (p: Vec2) => spec.groves.some((g) => dist(g.at, p) < g.radius * 1.6 + 900)
  const woods = scatterWoods(
    land,
    spec.settledRadius * 1.12,
    spec.woods,
    (p) =>
      pointInPolygon(p, coast.sea) ||
      pointInPolygon(p, moor) ||
      Math.hypot(p[0], p[1]) < 2600 ||
      nearWater(p) ||
      nearGrove(p),
    rng.fork('woods'),
  ).filter((w) => !cleared(centroid(w.outline)))
  for (const { g, wood } of groves) {
    features.push({
      layer: 'forest', kind: 'polygon',
      points: rough.ring(wood.outline, ROUGH.forest.amp * 0.4, ROUGH.forest.step * 0.5),
      style: g.style, shade: relief.shadeAt(g.at),
    })
    for (const crown of wood.crowns) {
      features.push({
        layer: 'canopy', kind: 'polygon', points: crown,
        style: `${g.style}-canopy`, minZoom: REGION_LOD.canopy,
      })
    }
  }
  for (const w of woods) {
    features.push({
      layer: 'forest', kind: 'polygon',
      points: rough.ring(w.outline, ROUGH.forest.amp * 0.4, ROUGH.forest.step * 0.5),
      style: 'forest', shade: relief.shadeAt(centroid(w.outline)),
    })
    for (const crown of w.crowns) {
      features.push({
        layer: 'canopy', kind: 'polygon', points: crown,
        style: 'canopy', minZoom: REGION_LOD.canopy,
      })
    }
  }

  // ------------------------------------------------- lanes and settlements --
  // Anything a road or a line may be told to pass: settlements, the Shire's own
  // landmarks, and whatever the City exposes.
  const places = new Map<string, Vec2>(ctx.cityPlaces ?? [])
  const placeNames = new Map<string, string>(ctx.cityNames ?? [])
  for (const l of spec.landmarks) {
    places.set(l.id, l.at)
    placeNames.set(l.id, l.name)
  }

  // A coastal town goes where the coast actually is. The shoreline is noise;
  // an authored coordinate can only ever be a guess at it.
  const authoredSettlements = spec.settlements.map((st) => {
    if (st.snap !== 'coast') return st
    let best = coast.line[0]
    for (const q of coast.line) if (dist(q, st.at) < dist(best, st.at)) best = q
    const inland = 420
    return {
      ...st,
      at: [best[0] - coast.seaward[0] * inland, best[1] - coast.seaward[1] * inland] as Vec2,
    }
  })
  for (const st of authoredSettlements) {
    places.set(st.id, st.at)
    if (st.name) placeNames.set(st.id, st.name)
  }

  const { settlements, lanes } = populate(
    { ...spec, settlements: authoredSettlements },
    coast, moor, land, streams, crossings, ctx.exits, places, rng.fork('settle'),
  )

  for (const l of lanes) {
    // Two representations of one road. A 30 m lane is a quarter of a pixel
    // across the whole Shire, so from afar it is drawn as a screen-width line
    // and only becomes a real corridor once that corridor is wide enough to
    // see. Same generalisation the city uses for its own streets.
    features.push({
      layer: 'laneline', kind: 'polyline', points: l.points,
      style: l.width >= 30 ? 'highroad' : 'laneline', maxZoom: REGION_LOD.corridors,
      name: l.name, canon: !!l.name,
    })
    features.push({
      layer: 'lane', kind: 'polygon',
      points: rough.ring(thicken(l.points, l.width), ROUGH.lane.amp, ROUGH.lane.step),
      style: 'lane', minZoom: REGION_LOD.corridors,
    })
  }

  let railStops = 0
  let railCourses = 0
  // ------------------------------------------------------------ rail lines --
  if (spec.rail && ctx.railHub) {
    const hub = ctx.railHub
    const hubName = placeNames.get(spec.rail.hub) ?? 'The Train Station'
    const towns = settlements.filter((st) => st.kind === 'town')
    const passing = settlements
      .filter((st) => st.kind !== 'farmstead')
      // A line does not call at a place it was laid to miss. Hamlet has no
      // halt because Hamlet has no line: the party walked.
      .filter((st) => !(st.canon && st.kind === 'village'))
      .map((st) => ({ at: st.at, name: st.canon ? st.name ?? undefined : undefined }))

    const resolve = (w: Waypoint): { at: Vec2; name?: string } | null => {
      if (typeof w !== 'string') return { at: w }
      const at = places.get(w)
      return at ? { at, name: placeNames.get(w) } : null
    }

    let rail: RailNetwork
    if (spec.rail.lines?.length) {
      rail = buildRailLines(
        hub, hubName,
        spec.rail.lines.flatMap((l) => {
          const to = resolve(l.to)
          if (!to) return []
          const via = (l.via ?? []).map(resolve).filter((v): v is { at: Vec2; name?: string } => !!v)
          return [{ name: l.name, via, to }]
        }),
        passing, spec.rail.haltRadius, rng.fork('rail'),
      )
    } else {
      rail = buildRail(
        hub,
        towns.map((t) => ({ at: t.at, name: t.name ?? undefined })),
        spec.rail.trunks,
        ctx.railWorks,
        passing,
        spec.rail.haltRadius,
        // Stop short of the sea and of the unfarmed country beyond the Shire.
        (bearing) => {
          const step = 900
          let r = step
          while (r < spec.settledRadius * 1.05) {
            const p: Vec2 = [Math.cos(bearing) * r, Math.sin(bearing) * r]
            if (pointInPolygon(p, coast.sea)) break
            r += step
          }
          return Math.max(spec.settledRadius * 0.4, r - step)
        },
        rng.fork('rail'),
      )
    }
    // Drawn twice: a white bed, then dark ties over it. That is the standard
    // railway symbol, and it survives being read across a busy quilt of fields
    // in a way a single line of either colour does not.
    for (const c of rail.courses) {
      const bed = c.kind === 'spur' ? 'railbedspur' : 'railbed'
      const ties = c.kind === 'spur' ? 'railspur' : 'rail'
      features.push({ layer: 'railbed', kind: 'polyline', points: c.points, style: bed })
      features.push({
        layer: 'rail', kind: 'polyline', points: c.points, style: ties,
        name: c.name, canon: !!c.name,
      })
    }
    for (const st of rail.stops) {
      // The hub and anything inside the City already carry a landmark label.
      const inTown = Math.hypot(st.at[0], st.at[1]) < 2600
      features.push({
        layer: 'railstop', kind: 'point', points: [st.at],
        style: st.kind === 'halt' ? 'halt' : 'depot',
        // Halts are too small to see from across the Shire; depots are not.
        minZoom: st.kind === 'halt' ? 0.5 : 0,
        name: inTown ? undefined : st.name, canon: !!st.name,
      })
    }
    railStops = rail.stops.length
    railCourses = rail.courses.length
  }

  // ------------------------------------------------------ fields and roofs --
  const frng = rng.fork('fields')
  let fieldCount = 0
  let roofCount = 0

  // Fields tessellate the ground between the lanes rather than sitting on it as
  // separate patches. Farmland has no gaps: every acre belongs to some field,
  // boundaries are shared, and what varies is the crop.
  // One predicate for anything that must not be built on.
  const waterBodies: Vec2[][] = [...ctx.waters.bands, coast.sea]
  const inWater = (p: Vec2) => waterBodies.some((w) => pointInPolygon(p, w))

  const barriers: Vec2[][] = [
    ...lanes.map((l) => thicken(l.points, l.width * 2.4)),
    ...streams.map((st) => thicken(st.line, st.width * 2.2)),
    ...woods.map((w) => w.outline),
    ...groves.map(({ wood }) => wood.outline),
    ctx.waters.river.band,
    moor,
    coast.sea,
  ]
  for (const piece of farmland) {
    for (const parcel of subtractAll(piece, barriers)) {
      if (polyArea(parcel) < FIELD_AREA * 0.4) continue
      // Field size follows distance from the market, as it historically did:
      // intensive smallholdings and market gardens close in, big arable blocks
      // further out. It also does the visual work of easing the City outward
      // instead of ending it.
      const parcelAt = centroid(parcel[0])
      const outness = Math.min(1, dist(parcelAt, [0, 0]) / spec.settledRadius)
      const size = FIELD_AREA * (0.5 + 1.0 * Math.pow(outness, 0.8))

      for (const field of subdivide(parcel[0], size, frng, 0, 15)) {
        if (polygonArea(field) < size * 0.18) continue
        const here = centroid(field)
        const q = land.quality(here)
        // Farming thins to nothing at the edge of the mapped country, leaving
        // open ground rather than a hard line where the Shire stops.
        const reach = Math.min(1, dist(here, [0, 0]) / spec.settledRadius)
        const worked = Math.max(0, 1 - Math.pow(reach, 5.0))
        // Poor ground is not ploughed. Leaving it unfielded is what puts belts
        // of rough grazing between the arable, instead of one uniform quilt.
        if (!frng.chance((0.25 + q * 0.85) * worked)) continue
        const crop = frng.pick(q > 0.55 ? ARABLE : GRAZING)
        if (cleared(here)) continue
        fieldCount++
        features.push({
          layer: 'field', kind: 'polygon',
          points: rough.ring(field, ROUGH.field.amp, ROUGH.field.step),
          style: crop, minZoom: REGION_LOD.canopy,
          shade: relief.shadeAt(here),
        })
      }
    }
  }

  for (const s of settlements) {
    for (const roof of settlementBuildings(s, frng, inWater)) {
      roofCount++
      features.push({
        layer: 'settlement', kind: 'polygon', points: roof,
        style: 'settlement', minZoom: REGION_LOD.settlement,
      })
    }
  }

  // Every town and village gets a mark, named or not. The vault calls Hamlet
  // "the only named village", so a map that printed names for the rest would be
  // contradicting it — but they are still there, and still need drawing.
  for (const st of settlements) {
    if (st.kind === 'farmstead') continue
    features.push({
      layer: 'place', kind: 'point', points: [st.at],
      style: st.kind === 'town' ? 'town' : 'village',
      // Roofs take over once they are large enough to see.
      maxZoom: REGION_LOD.settlement,
      minZoom: st.kind === 'town' || st.canon ? 0 : 0.045,
    })
  }

  // Named places get a label; the unnamed farm settlements stay anonymous.
  for (const st of settlements) {
    if (!st.name) continue
    features.push({
      layer: 'landmark', kind: 'point', points: [st.at],
      style: 'landmark', name: st.name,
      // Hamlet and Seaside are the settlements the vault names; every other
      // place name in the Shire is this project's invention.
      canon: !!st.canon,
      kindHint: st.kind === 'town' ? 'port' : 'village',
      rank: st.kind === 'town' && st.canon ? 'town' : undefined,
      // Prominence is not size. Market towns earn a label from across the
      // region because they are big; an authored settlement earns one because
      // it is *named in the vault* — Hamlet is fewer than a hundred people, and
      // is also the place a reader is most likely to hunt for.
      minZoom: st.kind === 'town' || st.canon ? 0 : 0.12,
    })
  }
  for (const l of spec.landmarks) {
    features.push({
      layer: 'landmark', kind: 'point', points: [l.at],
      style: 'landmark', name: l.name, kindHint: l.kind, minZoom: 0, canon: true,
    })
  }

  // The story's lakes have no names of their own, only what was met there.
  for (const { lake } of lakes) {
    if (!lake.label) continue
    features.push({
      layer: 'landmark', kind: 'point', points: [lake.at],
      style: 'landmark', name: lake.label, kindHint: 'lake', minZoom: 0, canon: true,
    })
  }
  // A signpost names what lies off the sheet, and `along` is the way it points.
  for (const s of spec.signposts) {
    const a = (s.bearing * Math.PI) / 180
    const tip: Vec2 = [s.at[0] + Math.sin(a) * 3000, s.at[1] - Math.cos(a) * 3000]
    features.push({
      layer: 'landmark', kind: 'point', points: [s.at], along: [s.at, tip],
      style: 'landmark', name: `To the ${s.name}`, kindHint: 'signpost', minZoom: 0, canon: true,
    })
  }
  // The river is named twice: once in the lower valley, once above the City.
  const riverLine = ctx.waters.river.line
  // By distance, not by vertex: the vertices crowd together in the City, and a
  // label placed by vertex count lands on top of it.
  const reach: number[] = [0]
  for (let i = 1; i < riverLine.length; i++) reach.push(reach[i - 1] + dist(riverLine[i - 1], riverLine[i]))
  const labelAt = (fraction: number): { at: Vec2; along: Vec2[] } => {
    const target = fraction * reach[reach.length - 1]
    let i = 0
    while (i < reach.length - 1 && reach[i] < target) i++
    return { at: riverLine[i], along: riverLine.slice(Math.max(0, i - 14), i + 15) }
  }
  for (const [fraction, name] of [
    [0.74, spec.river.name],
    [0.24, spec.river.formerName ? `${spec.river.name}, once ${spec.river.formerName}` : spec.river.name],
  ] as [number, string][]) {
    const { at, along } = labelAt(fraction)
    features.push({
      layer: 'landmark', kind: 'point', points: [at], along,
      style: 'landmark', name, minZoom: 0, maxZoom: 0.45, canon: true, rank: 'water',
    })
  }

  return {
    features,
    coast,
    extent: spec.extent,
    stats: {
      towns: settlements.filter((s) => s.kind === 'town').length,
      settlements: settlements.length,
      streams: streams.length,
      woods: woods.length,
      lanes: lanes.length,
      railCourses,
      railStops,
      fields: fieldCount,
      farmRoofs: roofCount,
    },
  }
}

export type { Settlement, Rng }
