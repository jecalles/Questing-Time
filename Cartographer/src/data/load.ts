/**
 * Parse and validate the authored canon.
 *
 * Validation exists for the edit loop: a typo in the YAML should say what is
 * wrong and where, not silently render a blank map and leave you guessing.
 */

import yaml from 'js-yaml'
import type {
  CitySpec, CliffSpec, CompoundSpec, DistrictSpec, GroveSpec, LandmarkSpec, NucleusSpec,
  RailLineSpec, RegionLandmarkSpec, RegionRoadSpec, RegionSpec, SettlementSpec, StreamSpec,
  StreetCharacter, Vec2, VoidSpec, WingSpec, Waypoint,
} from '../types'

const CHARACTERS: StreetCharacter[] = ['grid', 'radial', 'tangled', 'garden']
const COMPOUND_KINDS = ['quads', 'keep', 'hexagon'] as const
const DROPS = ['north', 'south', 'east', 'west'] as const

export class SpecError extends Error {}

function spires(v: unknown, where: string): string[] | undefined {
  if (v === undefined) return undefined
  if (!Array.isArray(v) || v.length !== 6 || v.some((s) => typeof s !== 'string')) {
    fail(where, 'expected six school names, one per corner')
  }
  return v as string[]
}

function wing(v: unknown, where: string): WingSpec | undefined {
  if (v === undefined) return undefined
  const w = v as Record<string, unknown>
  const side = num(w.frontSide, `${where}.frontSide`, 1)
  if (side !== 1 && side !== -1) fail(`${where}.frontSide`, 'must be 1 or -1')
  return {
    length: num(w.length, `${where}.length`),
    width: num(w.width, `${where}.width`, 16),
    front: num(w.front, `${where}.front`, 0),
    frontSide: side,
    amphitheatre: num(w.amphitheatre, `${where}.amphitheatre`, 0),
  }
}

const fail = (where: string, msg: string): never => {
  throw new SpecError(`${where}: ${msg}`)
}

function vec2(v: unknown, where: string): Vec2 {
  if (!Array.isArray(v) || v.length !== 2 || v.some((n) => typeof n !== 'number' || !isFinite(n))) {
    fail(where, `expected a coordinate pair like [120, -40], got ${JSON.stringify(v)}`)
  }
  return v as Vec2
}

function num(v: unknown, where: string, fallback?: number): number {
  if (v === undefined && fallback !== undefined) return fallback
  if (typeof v !== 'number' || !isFinite(v)) fail(where, `expected a number, got ${JSON.stringify(v)}`)
  return v as number
}

function str(v: unknown, where: string): string {
  if (typeof v !== 'string' || !v.trim()) fail(where, `expected a non-empty string, got ${JSON.stringify(v)}`)
  return v as string
}

/** A place by id, or a bare coordinate. Ids are resolved later, by whoever
 *  knows what places exist. */
function waypoint(v: unknown, where: string): Waypoint {
  if (typeof v === 'string' && v.trim()) return v
  return vec2(v, where)
}

export function parseCity(source: string): CitySpec {
  let raw: Record<string, unknown>
  try {
    raw = yaml.load(source) as Record<string, unknown>
  } catch (e) {
    throw new SpecError(`city.yaml is not valid YAML — ${(e as Error).message}`)
  }
  if (!raw || typeof raw !== 'object') throw new SpecError('city.yaml is empty')

  const districtsRaw = raw.districts
  if (!Array.isArray(districtsRaw) || !districtsRaw.length) {
    throw new SpecError('districts: at least one district is required')
  }
  const seen = new Set<string>()
  const districts: DistrictSpec[] = districtsRaw.map((d: Record<string, unknown>, i) => {
    const where = `districts[${i}]`
    const id = str(d.id, `${where}.id`)
    if (seen.has(id)) fail(where, `duplicate district id "${id}"`)
    seen.add(id)
    return {
      id,
      name: str(d.name, `${where}.name`),
      ringRoad: d.ringRoad as DistrictSpec['ringRoad'],
      style: d.style as string | undefined,
      secret: !!d.secret,
      invented: !!d.invented,
    }
  })

  const nucleiRaw = raw.nuclei
  if (!Array.isArray(nucleiRaw) || !nucleiRaw.length) {
    throw new SpecError('nuclei: the city is built from villages; at least one is required')
  }
  const nuclei: NucleusSpec[] = nucleiRaw.map((n: Record<string, unknown>, i) => {
    const where = `nuclei[${i}]`
    const character = n.character as StreetCharacter
    if (!CHARACTERS.includes(character)) {
      fail(`${where}.character`, `must be one of ${CHARACTERS.join(', ')} — got ${JSON.stringify(n.character)}`)
    }
    const district = str(n.district, `${where}.district`)
    if (!seen.has(district)) {
      fail(`${where}.district`, `"${district}" is not a known district id`)
    }
    return {
      id: str(n.id, `${where}.id`),
      name: str(n.name, `${where}.name`),
      district,
      at: vec2(n.at, `${where}.at`),
      radius: num(n.radius, `${where}.radius`),
      character,
      density: num(n.density, `${where}.density`, 1),
      roughness: num(n.roughness, `${where}.roughness`, 0.22),
    }
  })

  const compounds: CompoundSpec[] = ((raw.compounds as Record<string, unknown>[]) ?? []).map(
    (c, i) => {
      const where = `compounds[${i}]`
      const district = str(c.district, `${where}.district`)
      if (!seen.has(district)) fail(`${where}.district`, `"${district}" is not a known district id`)
      const kind = (c.kind ?? (c.keep ? 'keep' : 'quads')) as CompoundSpec['kind']
      if (!COMPOUND_KINDS.includes(kind as (typeof COMPOUND_KINDS)[number])) {
        fail(`${where}.kind`, `must be one of ${COMPOUND_KINDS.join(', ')} — got ${JSON.stringify(c.kind)}`)
      }
      return {
        id: str(c.id, `${where}.id`),
        name: str(c.name, `${where}.name`),
        kind,
        district,
        at: vec2(c.at, `${where}.at`),
        radius: num(c.radius, `${where}.radius`),
        keep: c.keep as string | undefined,
        gate: c.gate as string | undefined,
        angle: c.angle === undefined ? undefined : num(c.angle, `${where}.angle`),
        quadSize: c.quadSize === undefined ? undefined : num(c.quadSize, `${where}.quadSize`),
        keepSize: c.keepSize === undefined ? undefined : num(c.keepSize, `${where}.keepSize`),
        wallWidth: c.wallWidth === undefined ? undefined : num(c.wallWidth, `${where}.wallWidth`),
        spires: spires(c.spires, `${where}.spires`),
        wing: wing(c.wing, `${where}.wing`),
      }
    },
  )

  const voids: VoidSpec[] = ((raw.voids as Record<string, unknown>[]) ?? []).map((v, i) => ({
    id: str(v.id, `voids[${i}].id`),
    name: v.name === undefined ? undefined : str(v.name, `voids[${i}].name`),
    at: vec2(v.at, `voids[${i}].at`),
    radius: num(v.radius, `voids[${i}].radius`),
    kind: (v.kind as VoidSpec['kind']) ?? 'hollow',
  }))

  const cliffs: CliffSpec[] = ((raw.cliffs as Record<string, unknown>[]) ?? []).map((c, i) => {
    const where = `cliffs[${i}]`
    const drop = (c.drop ?? 'north') as CliffSpec['drop']
    if (!DROPS.includes(drop)) fail(`${where}.drop`, `must be one of ${DROPS.join(', ')}`)
    const points = ((c.points as unknown[]) ?? []).map((p, j) => vec2(p, `${where}.points[${j}]`))
    if (points.length < 2) fail(`${where}.points`, 'needs at least two points')
    return {
      id: str(c.id, `${where}.id`),
      name: c.name === undefined ? undefined : str(c.name, `${where}.name`),
      points,
      drop,
    }
  })

  const landmarksRaw = Array.isArray(raw.landmarks) ? raw.landmarks : []
  const landmarks: LandmarkSpec[] = landmarksRaw.map((l: Record<string, unknown>, i) => {
    const where = `landmarks[${i}]`
    return {
      id: str(l.id, `${where}.id`),
      name: str(l.name, `${where}.name`),
      kind: str(l.kind, `${where}.kind`) as LandmarkSpec['kind'],
      at: vec2(l.at, `${where}.at`),
      minZoom: l.minZoom === undefined ? undefined : num(l.minZoom, `${where}.minZoom`),
      secret: !!l.secret,
      invented: !!l.invented,
    }
  })

  const riverRaw = raw.river as Record<string, unknown> | undefined
  const river = riverRaw
    ? {
        name: str(riverRaw.name, 'river.name'),
        width: num(riverRaw.width, 'river.width'),
        points: (riverRaw.points as unknown[]).map((p, i) => vec2(p, `river.points[${i}]`)),
      }
    : undefined
  if (river && river.points.length < 2) fail('river.points', 'needs at least two control points')

  // Roads reference landmarks and districts by id; catch broken links up front.
  const ids = new Set<string>([
    ...districts.map((d) => d.id),
    ...nuclei.map((n) => n.id),
    ...landmarks.map((l) => l.id),
  ])
  const roads = ((raw.roads as Record<string, unknown>[]) ?? []).map((r, i) => {
    const where = `roads[${i}]`
    const via = ((r.via as unknown[]) ?? []).map((w, j) => waypoint(w, `${where}.via[${j}]`))
    for (const ref of via) {
      if (typeof ref === 'string' && !ids.has(ref)) {
        fail(`${where}.via`, `"${ref}" is not a known district or landmark id`)
      }
    }
    if (via.length < 2) fail(`${where}.via`, 'needs at least two waypoints')
    return {
      name: str(r.name, `${where}.name`), via, style: r.style as string | undefined,
      width: r.width === undefined ? undefined : num(r.width, `${where}.width`),
    }
  })

  return {
    name: str(raw.name, 'name'),
    seed: num(raw.seed, 'seed'),
    population: num(raw.population, 'population', 0),
    center: vec2(raw.center ?? [0, 0], 'center'),
    radius: num(raw.radius, 'radius'),
    densityFalloff: num(raw.densityFalloff, 'densityFalloff', 2),
    edgeNoise: num(raw.edgeNoise, 'edgeNoise', 0.15),
    river,
    districts,
    nuclei,
    voids,
    compounds,
    cliffs,
    landmarks,
    roads,
    narrows: ((raw.narrows as Record<string, unknown>[]) ?? []).map((n, i) => ({
      id: str(n.id, `narrows[${i}].id`),
      at: vec2(n.at, `narrows[${i}].at`),
      radius: num(n.radius, `narrows[${i}].radius`),
      width: num(n.width, `narrows[${i}].width`),
    })),
  }
}

export function parseRegion(source: string): RegionSpec {
  let raw: Record<string, unknown>
  try {
    raw = yaml.load(source) as Record<string, unknown>
  } catch (e) {
    throw new SpecError(`region.yaml is not valid YAML — ${(e as Error).message}`)
  }
  if (!raw || typeof raw !== 'object') throw new SpecError('region.yaml is empty')

  const coastRaw = (raw.coast ?? {}) as Record<string, unknown>
  const moorRaw = (raw.moor ?? {}) as Record<string, unknown>
  const riverRaw = (raw.river ?? {}) as Record<string, unknown>
  const villagesRaw = (raw.villages ?? {}) as Record<string, unknown>
  const fieldsRaw = (raw.fields ?? {}) as Record<string, unknown>

  const settlements: SettlementSpec[] = ((raw.settlements as Record<string, unknown>[]) ?? []).map(
    (s, i) => ({
      id: str(s.id, `settlements[${i}].id`),
      // `name: ~` is YAML null — an unnamed farm settlement, which the source
      // only ever describes in bulk.
      name: s.name == null ? null : str(s.name, `settlements[${i}].name`),
      at: vec2(s.at, `settlements[${i}].at`),
      size: num(s.size, `settlements[${i}].size`, 0.5),
      kind: s.kind === 'town' ? 'town' : s.kind === undefined ? undefined : 'village',
      snap: s.snap === 'coast' ? 'coast' : undefined,
      canon: !!s.canon,
    }),
  )

  const streams: StreamSpec[] = ((raw.streams as Record<string, unknown>[]) ?? []).map((s, i) => {
    const where = `streams[${i}]`
    const points = ((s.points as unknown[]) ?? []).map((p, j) => vec2(p, `${where}.points[${j}]`))
    if (points.length < 2) fail(`${where}.points`, 'needs at least two points')
    return {
      id: str(s.id, `${where}.id`),
      name: s.name == null ? undefined : str(s.name, `${where}.name`),
      width: num(s.width, `${where}.width`, 16),
      points,
    }
  })

  const regionLandmarks: RegionLandmarkSpec[] = (
    (raw.landmarks as Record<string, unknown>[]) ?? []
  ).map((l, i) => ({
    id: str(l.id, `landmarks[${i}].id`),
    name: str(l.name, `landmarks[${i}].name`),
    kind: str(l.kind, `landmarks[${i}].kind`) as RegionLandmarkSpec['kind'],
    at: vec2(l.at, `landmarks[${i}].at`),
  }))

  const regionRoads: RegionRoadSpec[] = ((raw.roads as Record<string, unknown>[]) ?? []).map(
    (r, i) => {
      const where = `roads[${i}]`
      const via = ((r.via as unknown[]) ?? []).map((w, j) => waypoint(w, `${where}.via[${j}]`))
      if (via.length < 2) fail(`${where}.via`, 'needs at least two waypoints')
      return {
        name: r.name == null ? undefined : str(r.name, `${where}.name`),
        via,
        width: r.width === undefined ? undefined : num(r.width, `${where}.width`),
      }
    },
  )

  const railRaw = raw.rail as Record<string, unknown> | undefined
  const railLines: RailLineSpec[] | undefined = railRaw?.lines
    ? (railRaw.lines as Record<string, unknown>[]).map((l, i) => ({
        name: l.name == null ? undefined : str(l.name, `rail.lines[${i}].name`),
        via: l.via
          ? (l.via as unknown[]).map((w, j) => waypoint(w, `rail.lines[${i}].via[${j}]`))
          : undefined,
        to: waypoint(l.to, `rail.lines[${i}].to`),
      }))
    : undefined

  const approach = ((riverRaw.approach as unknown[]) ?? []).map((p, i) =>
    vec2(p, `river.approach[${i}]`))
  const exitPts = ((riverRaw.exit as unknown[]) ?? []).map((p, i) => vec2(p, `river.exit[${i}]`))
  if (approach.length + exitPts.length < 2) {
    fail('river', 'needs approach and exit control points')
  }
  const loopRaw = riverRaw.loop as Record<string, unknown> | undefined
  const loop = loopRaw
    ? {
        at: vec2(loopRaw.at, 'river.loop.at'),
        radius: num(loopRaw.radius, 'river.loop.radius'),
        entry: num(loopRaw.entry, 'river.loop.entry'),
        exit: num(loopRaw.exit, 'river.loop.exit'),
      }
    : undefined

  const strip = (fieldsRaw.strip as number[]) ?? [260, 900]
  const per = (fieldsRaw.perSettlement as number[]) ?? [7, 18]

  return {
    name: str(raw.name, 'name'),
    seed: num(raw.seed, 'seed'),
    population: num(raw.population, 'population', 0),
    settledRadius: num(raw.settledRadius, 'settledRadius'),
    extent: num(raw.extent, 'extent'),
    coast: {
      at: vec2(coastRaw.at, 'coast.at'),
      bearing: num(coastRaw.bearing, 'coast.bearing'),
      roughness: num(coastRaw.roughness, 'coast.roughness', 0.15),
      shallows: num(coastRaw.shallows, 'coast.shallows', 800),
    },
    moor: {
      at: vec2(moorRaw.at, 'moor.at'),
      radius: num(moorRaw.radius, 'moor.radius'),
      roughness: num(moorRaw.roughness, 'moor.roughness', 0.2),
    },
    ranges: ((raw.ranges as Record<string, unknown>[]) ?? []).map((r, i) => {
      const points = ((r.points as unknown[]) ?? []).map((p, j) => vec2(p, `ranges[${i}].points[${j}]`))
      if (points.length < 2) fail(`ranges[${i}].points`, 'needs at least two points')
      return { id: str(r.id, `ranges[${i}].id`), width: num(r.width, `ranges[${i}].width`), points }
    }),
    lakes: ((raw.lakes as Record<string, unknown>[]) ?? []).map((l, i) => ({
      id: str(l.id, `lakes[${i}].id`),
      label: l.label == null ? undefined : str(l.label, `lakes[${i}].label`),
      at: vec2(l.at, `lakes[${i}].at`),
      size: vec2(l.size, `lakes[${i}].size`),
    })),
    signposts: ((raw.signposts as Record<string, unknown>[]) ?? []).map((s, i) => ({
      id: str(s.id, `signposts[${i}].id`),
      name: str(s.name, `signposts[${i}].name`),
      at: vec2(s.at, `signposts[${i}].at`),
      bearing: num(s.bearing, `signposts[${i}].bearing`),
      note: s.note == null ? undefined : str(s.note, `signposts[${i}].note`),
    })),
    river: {
      name: str(riverRaw.name, 'river.name'),
      formerName: riverRaw.formerName == null ? undefined : str(riverRaw.formerName, 'river.formerName'),
      widthAtSource: num(riverRaw.widthAtSource, 'river.widthAtSource', 20),
      widthAtCity:
        riverRaw.widthAtCity === undefined ? undefined : num(riverRaw.widthAtCity, 'river.widthAtCity'),
      widthAtMouth: num(riverRaw.widthAtMouth, 'river.widthAtMouth', 400),
      approach,
      loop,
      exit: exitPts,
    },
    rail: railRaw
      ? {
          name: str(railRaw.name, 'rail.name'),
          hub: str(railRaw.hub, 'rail.hub'),
          works: railRaw.works as string | undefined,
          trunks: num(railRaw.trunks, 'rail.trunks', railLines?.length ?? 4),
          haltRadius: num(railRaw.haltRadius, 'rail.haltRadius', 1400),
          lines: railLines,
        }
      : undefined,
    settlements,
    streams,
    landmarks: regionLandmarks,
    roads: regionRoads,
    villages: {
      towns: num(villagesRaw.towns, 'villages.towns', 5),
      villages: num(villagesRaw.villages, 'villages.villages', 55),
      farmsteads: num(villagesRaw.farmsteads, 'villages.farmsteads', 80),
    },
    relief: ((raw.relief as Record<string, unknown>[]) ?? []).map((r, i) => ({
      at: vec2(r.at, `relief[${i}].at`),
      height: num(r.height, `relief[${i}].height`),
    })),
    tributaries: num(raw.tributaries, 'tributaries', 5),
    woods: num(raw.woods, 'woods', 26),
    groves: ((raw.groves as Record<string, unknown>[]) ?? []).map((g, i): GroveSpec => ({
      id: str(g.id, `groves[${i}].id`),
      style: str(g.style ?? 'forest', `groves[${i}].style`),
      at: vec2(g.at, `groves[${i}].at`),
      radius: num(g.radius, `groves[${i}].radius`),
    })),
    fields: {
      perSettlement: [per[0], per[1]],
      strip: [strip[0], strip[1]],
    },
  }
}
