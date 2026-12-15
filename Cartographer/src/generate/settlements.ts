/**
 * Towns, villages, farmsteads, and the roads between them.
 *
 * The shape of this is hierarchical, because medieval settlement is. A handful
 * of **market towns** sit where the geography suggests — river confluences,
 * fords, good ground a day's cart from the city. **Villages** cluster round
 * those at roughly parish spacing. **Farmsteads** fill in wherever the land is
 * worth working.
 *
 * Roads follow the same hierarchy rather than radiating. High roads join the
 * city to its market towns and the towns to each other, so there are useful
 * cross-country routes that never touch the city at all. Local lanes then grow
 * outward from whatever is already connected, nearest first — which is how a
 * lane network actually accretes, and it produces branching trees hanging off
 * each town instead of one straight line with everything threaded onto it.
 */

import type { RegionSpec, SettlementSpec, Vec2, Waypoint } from '../types'
import type { Rng } from './rng'
import { dist, pointInPolygon, spline } from './geometry'
import type { Coast } from './terrain'
import type { Land } from './land'
import type { Stream } from './hydrology'

export type SettlementKind = 'town' | 'village' | 'farmstead'

export interface Settlement extends Omit<SettlementSpec, 'kind'> {
  kind: SettlementKind
  /** Bearing of the road it grew along, so its fields align to it. */
  along: number
}

export interface Lane {
  points: Vec2[]
  width: number
  /** Only authored roads carry one. */
  name?: string
}

export interface CityExit {
  at: Vec2
  heading: number
}

export interface Placement {
  settlements: Settlement[]
  lanes: Lane[]
}

const CITY_SKIRT = 2100

interface Context {
  region: RegionSpec
  coast: Coast
  forest: Vec2[]
  land: Land
  streams: Stream[]
  crossings: Vec2[]
  exits: CityExit[]
}

const habitable = (p: Vec2, ctx: Context): boolean =>
  !pointInPolygon(p, ctx.coast.sea) && !pointInPolygon(p, ctx.forest)

/**
 * A road between two places, wandering the way roads do.
 *
 * The offset is a random *walk* rather than independent jitter per point: each
 * step carries the previous one forward, so the line develops long meanders
 * instead of buzzing about the straight line and averaging back onto it. That
 * distinction matters more than it sounds — independent offsets measure as
 * almost perfectly straight however large you make them, which is exactly what
 * a road must not be when there are ruler-straight traincar courses beside it.
 */
function route(a: Vec2, b: Vec2, rng: Rng, wander = 0.15): Vec2[] {
  const d = dist(a, b) || 1
  const segments = Math.max(3, Math.min(11, Math.round(d / 2200)))
  const n: Vec2 = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]
  const pts: Vec2[] = [a]
  let drift = 0
  for (let i = 1; i < segments; i++) {
    const t = i / segments
    drift += rng.gauss(0, d * wander)
    // Ease the wander to nothing at both ends so it still meets its junctions.
    const taper = Math.sin(t * Math.PI)
    pts.push([
      a[0] + (b[0] - a[0]) * t + n[0] * drift * taper,
      a[1] + (b[1] - a[1]) * t + n[1] * drift * taper,
    ])
  }
  pts.push(b)
  return spline(pts, 9)
}

/** Trim a road where it runs into the sea. */
function toShore(line: Vec2[], coast: Coast): Vec2[] {
  const out: Vec2[] = []
  for (const p of line) {
    out.push(p)
    if (pointInPolygon(p, coast.sea)) break
  }
  return out.length >= 2 ? out : line.slice(0, 2)
}

function gabrielEdges(points: Vec2[]): [number, number][] {
  const edges: [number, number][] = []
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const mid: Vec2 = [(points[i][0] + points[j][0]) / 2, (points[i][1] + points[j][1]) / 2]
      const r = dist(points[i], points[j]) / 2
      let blocked = false
      for (let k = 0; k < points.length && !blocked; k++) {
        if (k === i || k === j) continue
        if (dist(points[k], mid) < r) blocked = true
      }
      if (!blocked) edges.push([i, j])
    }
  }
  return edges
}

/** Market towns: confluences and fords first, good ground otherwise. */
function placeTowns(ctx: Context, count: number, fixed: Settlement[], rng: Rng): Settlement[] {
  const towns: Settlement[] = []
  const minSpacing = ctx.region.settledRadius * 0.34
  // An authored town already holds its patch of country.
  const crowded = (at: Vec2) =>
    fixed.some((f) => f.kind === 'town' && dist(f.at, at) < minSpacing * 0.8)

  const candidates = [...ctx.crossings]
    .filter((p) => {
      const d = Math.hypot(p[0], p[1])
      return d > ctx.region.settledRadius * 0.22 && d < ctx.region.settledRadius * 0.95
    })
    .sort((a, b) => ctx.land.quality(b) - ctx.land.quality(a))

  for (const at of candidates) {
    if (towns.length >= count) break
    if (!habitable(at, ctx)) continue
    if (towns.some((t) => dist(t.at, at) < minSpacing) || crowded(at)) continue
    towns.push({
      id: `town-${towns.length}`,
      name: villageName(rng),
      at,
      size: rng.range(1.5, 2.3),
      kind: 'town',
      along: rng.range(0, Math.PI),
    })
  }

  // If the water did not offer enough sites, fall back to the best dry ground.
  let guard = 0
  while (towns.length < count && guard++ < count * 200) {
    const a = rng.range(0, Math.PI * 2)
    const r = rng.range(ctx.region.settledRadius * 0.3, ctx.region.settledRadius * 0.9)
    const at: Vec2 = [Math.cos(a) * r, Math.sin(a) * r]
    if (!habitable(at, ctx)) continue
    if (ctx.land.quality(at) < 0.5) continue
    if (towns.some((t) => dist(t.at, at) < minSpacing) || crowded(at)) continue
    towns.push({
      id: `town-${towns.length}`,
      name: villageName(rng),
      at,
      size: rng.range(1.4, 2.1),
      kind: 'town',
      along: rng.range(0, Math.PI),
    })
  }
  return towns
}

/** Parishes gather round their market town, and round water. */
function placeVillages(ctx: Context, towns: Settlement[], count: number, rng: Rng): Settlement[] {
  const out: Settlement[] = []
  const spacing = 2100
  let guard = 0

  while (out.length < count && guard++ < count * 90) {
    let at: Vec2
    const roll = rng.next()
    if (roll < 0.5 && towns.length) {
      // In a town's orbit — its parishes.
      const t = rng.pick(towns)
      const a = rng.range(0, Math.PI * 2)
      const r = rng.range(spacing, ctx.region.settledRadius * 0.3)
      at = [t.at[0] + Math.cos(a) * r, t.at[1] + Math.sin(a) * r]
    } else if (roll < 0.78 && ctx.crossings.length) {
      // On the water: a ford, a mill, a bridge.
      const c = rng.pick(ctx.crossings)
      at = [c[0] + rng.gauss(0, 700), c[1] + rng.gauss(0, 700)]
    } else {
      const a = rng.range(0, Math.PI * 2)
      const r = rng.range(CITY_SKIRT, ctx.region.settledRadius)
      at = [Math.cos(a) * r, Math.sin(a) * r]
    }

    const fromCity = Math.hypot(at[0], at[1])
    if (fromCity < CITY_SKIRT || fromCity > ctx.region.settledRadius * 1.05) continue
    if (!habitable(at, ctx)) continue
    // Good ground carries people; heath and bog do not.
    if (!rng.chance(Math.pow(ctx.land.quality(at), 1.5))) continue
    if (out.some((s) => dist(s.at, at) < spacing)) continue
    if (towns.some((t) => dist(t.at, at) < spacing * 1.2)) continue

    out.push({
      id: `village-${out.length}`,
      name: villageName(rng),
      at,
      size: rng.range(0.45, 0.95),
      kind: 'village',
      along: rng.range(0, Math.PI),
    })
  }
  return out
}

function placeFarmsteads(
  ctx: Context,
  taken: Settlement[],
  count: number,
  rng: Rng,
): Settlement[] {
  const out: Settlement[] = []
  let guard = 0
  while (out.length < count && guard++ < count * 70) {
    const a = rng.range(0, Math.PI * 2)
    const r = rng.range(CITY_SKIRT, ctx.region.settledRadius * 1.08)
    const at: Vec2 = [Math.cos(a) * r, Math.sin(a) * r]
    if (!habitable(at, ctx)) continue
    if (!rng.chance(Math.pow(ctx.land.quality(at), 1.2) * 0.85)) continue
    if (taken.some((s) => dist(s.at, at) < 1150)) continue
    if (out.some((s) => dist(s.at, at) < 1000)) continue
    out.push({
      id: `farmstead-${out.length}`,
      // Farmsteads are a family and a barn; they do not get a place name.
      name: null,
      at,
      size: rng.range(0.16, 0.34),
      kind: 'farmstead',
      along: rng.range(0, Math.PI),
    })
  }
  return out
}

export function populate(
  region: RegionSpec,
  coast: Coast,
  forest: Vec2[],
  land: Land,
  streams: Stream[],
  crossings: Vec2[],
  exits: CityExit[],
  /** Everything a road may be told to pass, by id. */
  places: Map<string, Vec2>,
  rng: Rng,
): Placement {
  const ctx: Context = { region, coast, forest, land, streams, crossings, exits }
  const { towns: townCount, villages: villageCount, farmsteads } = region.villages

  const fixed: Settlement[] = region.settlements.map((s) => ({
    ...s,
    kind: (s.kind ?? 'village') as SettlementKind,
    along: Math.atan2(s.at[1], s.at[0]) + Math.PI / 2,
  }))

  const towns = placeTowns(ctx, townCount, fixed, rng.fork('towns'))
  const villages = placeVillages(ctx, [...fixed.filter((f) => f.kind === 'town'), ...towns], villageCount, rng.fork('villages'))
  const settled = [...fixed, ...towns, ...villages]
  const steads = placeFarmsteads(ctx, settled, farmsteads, rng.fork('farmsteads'))
  const all = [...settled, ...steads]

  // ------------------------------------------------------------ high roads --
  const lanes: Lane[] = []
  const rrng = rng.fork('roads')
  // A hub is somewhere roads are *for*. A hamlet of a hundred people is not
  // one, however often the story goes there.
  const hubs = [...fixed.filter((f) => f.kind === 'town' || f.size >= 0.65), ...towns]

  /** The arterial that leaves town pointing most nearly at `toward`. */
  const exitToward = (toward: Vec2): Vec2 => {
    const want = Math.atan2(toward[1], toward[0])
    let from: Vec2 = [Math.cos(want) * CITY_SKIRT, Math.sin(want) * CITY_SKIRT]
    let bestGap = Infinity
    for (const e of exits) {
      const gap = Math.abs(Math.atan2(Math.sin(e.heading - want), Math.cos(e.heading - want)))
      if (gap < bestGap) { bestGap = gap; from = e.at }
    }
    return from
  }

  // Authored roads first. These are the ones somebody has walked.
  const reached = new Set<string>()
  const junctions: Vec2[] = []
  for (const road of region.roads) {
    const resolve = (w: Waypoint, next: Waypoint | undefined): Vec2 | null => {
      if (typeof w !== 'string') return w
      if (w === 'city') {
        const target = next === undefined ? null : typeof next === 'string' ? places.get(next) : next
        return target ? exitToward(target) : null
      }
      reached.add(w)
      return places.get(w) ?? null
    }
    const pts = road.via
      .map((w, i) => resolve(w, road.via[i + 1]))
      .filter((q): q is Vec2 => !!q)
    if (pts.length < 2) continue
    const line: Vec2[] = []
    for (let i = 0; i < pts.length - 1; i++) {
      const leg = route(pts[i], pts[i + 1], rrng, 0.07)
      line.push(...(i === 0 ? leg : leg.slice(1)))
    }
    lanes.push({ points: toShore(line, coast), width: road.width ?? 30, name: road.name })
    junctions.push(...pts.slice(1, -1))
  }

  // City to hub, leaving town along an arterial that already exists — or, where
  // an authored road already runs most of the way, turning off that instead.
  // Without this every town up the valley gets its own road out of the City,
  // three abreast beside the one somebody actually named.
  const trunk = lanes.flatMap((l) => l.points.filter((_, i) => i % 6 === 0))
  for (const hub of hubs) {
    if (reached.has(hub.id)) continue
    let from = exitToward(hub.at)
    const direct = dist(from, hub.at)
    for (const q of trunk) {
      if (dist(q, hub.at) < Math.min(direct * 0.62, dist(from, hub.at))) from = q
    }
    lanes.push({ points: toShore(route(from, hub.at, rrng), coast), width: 34 })
  }

  // Hub to hub, so the region has routes that never touch the city.
  const hubPts = hubs.map((h) => h.at)
  for (const [i, j] of gabrielEdges(hubPts)) {
    lanes.push({ points: toShore(route(hubPts[i], hubPts[j], rrng), coast), width: 27 })
  }

  // ---------------------------------------------------------- local lanes --
  // Grow outward from whatever is already on the network, nearest first. This
  // is how lanes accrete, and it branches instead of running in straight lines.
  const connected: Vec2[] = hubs.length ? [...hubs.map((h) => h.at), ...junctions] : [[0, 0]]
  const pending = all.filter((s) => !hubs.includes(s));
  {
    const remaining = [...pending]
    while (remaining.length) {
      let bestIdx = 0
      let bestFrom = connected[0]
      let bestD = Infinity
      remaining.forEach((s, idx) => {
        for (const c of connected) {
          const d = dist(c, s.at)
          if (d < bestD) { bestD = d; bestIdx = idx; bestFrom = c }
        }
      })
      const s = remaining.splice(bestIdx, 1)[0]
      // Beyond a certain reach a lane is not worth cutting; the place is remote.
      if (bestD < 9000) {
        lanes.push({
          points: route(bestFrom, s.at, rrng),
          width: s.kind === 'farmstead' ? 12 : 19,
        })
        s.along = Math.atan2(s.at[1] - bestFrom[1], s.at[0] - bestFrom[0])
      }
      connected.push(s.at)
    }
  }

  // A scatter of short tracks in the City's skirts: field roads, farm lanes and
  // the stubs of streets that never became streets. They carry the built-up
  // ground outward a little further so the City frays rather than stopping.
  const skirt = rrng
  for (let i = 0; i < 22; i++) {
    const a = skirt.range(0, Math.PI * 2)
    const r = skirt.range(CITY_SKIRT * 0.85, CITY_SKIRT * 2.6)
    const from: Vec2 = [Math.cos(a) * r, Math.sin(a) * r]
    if (!habitable(from, ctx)) continue
    const len = skirt.range(600, 2200)
    const heading = a + skirt.gauss(0, 1.1)
    const to: Vec2 = [from[0] + Math.cos(heading) * len, from[1] + Math.sin(heading) * len]
    if (!habitable(to, ctx)) continue
    lanes.push({ points: toShore(route(from, to, skirt), coast), width: skirt.chance(0.4) ? 15 : 10 })
  }

  // Any arterial nobody used still leaves town and becomes a country road.
  for (const e of exits) {
    const used = lanes.some((l) => dist(l.points[0], e.at) < 400)
    if (used) continue
    const far: Vec2 = [
      e.at[0] + Math.cos(e.heading) * region.extent,
      e.at[1] + Math.sin(e.heading) * region.extent,
    ]
    lanes.push({ points: toShore(route(e.at, far, rrng), coast), width: 24 })
  }

  return { settlements: all, lanes }
}

/**
 * A handful of roofs strung along the road the settlement grew on.
 *
 * `blocked` rejects any that would stand in water. Villages are placed at fords
 * and mill sites on purpose, so a good share of them sit right on a bank — and
 * without this check a good share of their houses sit in the stream.
 */
export function settlementBuildings(
  s: Settlement,
  rng: Rng,
  blocked: (p: Vec2) => boolean = () => false,
): Vec2[][] {
  const n = Math.max(3, Math.round(s.size * rng.range(14, 30)))
  const spread = 80 + s.size * 300
  const [cos, sin] = [Math.cos(s.along), Math.sin(s.along)]
  const out: Vec2[][] = []
  for (let i = 0; i < n; i++) {
    const u = rng.gauss(0, spread)
    const v = rng.gauss(0, spread * 0.4) + (rng.chance(0.5) ? 32 : -32)
    const cx = s.at[0] + u * cos - v * sin
    const cy = s.at[1] + u * sin + v * cos
    const w = rng.range(15, 30)
    const h = rng.range(12, 24)
    const a = s.along + rng.gauss(0, 0.3)
    const [ca, sa] = [Math.cos(a), Math.sin(a)]
    const roof = ([[-w, -h], [w, -h], [w, h], [-w, h]] as Vec2[]).map(
      ([x, y]) => [cx + x * ca - y * sa, cy + x * sa + y * ca] as Vec2,
    )
    // Corners *and* centre: a narrow stream can run straight through a roof
    // without touching any of its corners.
    if (roof.some(blocked) || blocked([cx, cy])) continue
    out.push(roof)
  }
  return out
}

/**
 * Shire place names. The source names only Hamlet and describes the rest in
 * aggregate, so these are invented — but an unlabelled dot is not a place.
 */
const HEAD = [
  'Nether', 'Upper', 'Little', 'Great', 'Old', 'Cold', 'Long', 'Far',
  'Marsh', 'Bell', 'Ox', 'Hart', 'Thistle', 'Barley', 'Miller', 'Corn',
  'Fen', 'Stone', 'Ash', 'Elm', 'Broad', 'Wither', 'Rush', 'Tally',
]
const TAIL = [
  'ford', 'combe', 'thorpe', 'wick', 'stead', 'bury', 'cote', 'hollow',
  'bottom', 'green', 'cross', 'gate', 'mill', 'barrow', 'fold', 'reach',
]

export function villageName(rng: Rng): string {
  const head = rng.pick(HEAD)
  const tail = rng.pick(TAIL)
  return rng.chance(0.16) ? `${head} ${tail[0].toUpperCase()}${tail.slice(1)}` : `${head}${tail}`
}
