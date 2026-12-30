/**
 * The orchestrator. Spec in, geometry IR out, deterministic for a given seed.
 *
 * Two orderings matter here, and both are the opposite of the obvious one.
 *
 * The arterial network is built *before* any street fabric: its corridors, the
 * river and the hollows are subtracted from each district to leave parcels, and
 * fabric grows inside those. Roads therefore bound the layout instead of being
 * painted over it.
 *
 * And the city is assembled from *villages outward* rather than from a centre
 * out. There is no boundary anywhere in this file — the built-up edge is
 * wherever the union of the nuclei happens to stop, which is ragged, lobed, and
 * fades into Squishnestashire without a line to cross.
 *
 * Every stage draws from its own forked RNG stream, so editing one village
 * leaves the rest of the city untouched.
 */

import type { CitySpec, Feature, Poly, StreetCharacter, Vec2 } from '../types'
import { makeRng, type Rng } from './rng'
import { bbox, centroid, dist, polyArea, spline, thicken, thickenPath } from './geometry'
import { makeRoughen } from './rough'
import { buildHollows, buildNuclei, builtUpArea, densityAt } from './nuclei'
import { partition, type District } from './districts'
import { MIN_PARCEL_AREA, generateFabric } from './streets'
import { footprints } from './buildings'
import { generateRoads, type CityExit } from './roads'
import { buildCompound } from './compound'
import { clipTo, cutOut, subtractAll } from './clip'

/** Target lot area in square metres, before the build-out gaps are punched in. */
const LOT_AREA = 700

export const LOD = {
  cityMass: 0.5,
  district: 0.35,
  roadway: 0.2,
  blocks: 0.5,
  buildings: 0.7,
  cityLandmarks: 0.55,
} as const

const ROUGH = {
  builtup: { amp: 7, step: 28 },
  district: { amp: 2.5, step: 20 },
  hollow: { amp: 5, step: 24 },
  roadway: { amp: 1.6, step: 14 },
  block: { amp: 1.0, step: 14 },
  building: { amp: 1.0, step: 11 },
} as const

export interface CityOptions {
  obstacles?: Vec2[][]
  /** The river's centreline, so the Falls can be laid square across it. */
  river?: Vec2[]
  /** Quantised relief band at a point. Ground layers tint by it so the City
   *  sits in the landscape rather than floating on top of it. */
  shadeAt?: (p: Vec2) => number
}

export interface CityResult {
  diag?: Record<string, Record<string, number>>
  features: Feature[]
  stats: Record<string, number>
  bounds: { min: Vec2; max: Vec2 }
  /** Where arterials leave town, so Squishnestashire's lanes start on them exactly. */
  exits: CityExit[]
}

export function generateCity(spec: CitySpec, options: CityOptions = {}): CityResult {
  const rng = makeRng(spec.seed)
  const features: Feature[] = []
  const rough = makeRoughen(rng.fork('ink'))
  const shadeAt = options.shadeAt ?? (() => 0)

  // --------------------------------------------------------- built-up land --
  const nuclei = buildNuclei(spec, rng.fork('nuclei'))
  const hollows = buildHollows(spec, rng.fork('voids'))
  const builtUp = builtUpArea(nuclei, hollows)

  // From far off the city is one built-up patch, nothing more.
  for (const poly of builtUp) {
    features.push({
      layer: 'boundary', kind: 'polygon',
      points: rough.ring(poly[0], ROUGH.builtup.amp, ROUGH.builtup.step),
      style: 'builtup', maxZoom: LOD.cityMass,
    })
  }

  // -------------------------------------------------------------- districts --
  const districts = partition(spec, nuclei, hollows)
  for (const d of districts) {
    for (const piece of d.pieces) {
      features.push({
        layer: 'district', kind: 'polygon',
        points: rough.ring(piece[0], ROUGH.district.amp, ROUGH.district.step),
        style: 'district', name: piece === d.polygon ? d.spec.name : undefined,
        district: d.spec.id, secret: d.spec.secret, minZoom: LOD.district,
        canon: !d.spec.invented, shade: shadeAt(centroid(piece[0])),
      })
    }
  }

  // Sunken ground: allotments, sheds, goats, and streets that stop at the lip.
  for (const h of hollows) {
    features.push({
      layer: 'hollow', kind: 'polygon',
      points: rough.ring(h.blob, ROUGH.hollow.amp, ROUGH.hollow.step),
      // A green and a square are open ground too; they are just meant to be.
      style: h.spec.kind && h.spec.kind !== 'hollow' ? h.spec.kind : 'hollow',
      name: h.spec.name, minZoom: LOD.district,
    })
  }

  // ------------------------------------------------------------- precincts --
  const landmarkAt = new Map(spec.landmarks.map((l) => [l.id, l.at]))
  const compounds = spec.compounds.map((c) =>
    buildCompound(
      c,
      c.keep ? landmarkAt.get(c.keep) : undefined,
      rng.fork(`compound:${c.id}`),
      c.gate ? landmarkAt.get(c.gate) : undefined,
    ),
  )

  // ---------------------------------------------------------------- scarps --
  // The lip is a line; the face below it is ground nobody builds on. The face
  // goes in with the obstacles, so streets stop at the top and start again at
  // the bottom instead of running down a cliff.
  const FACE = 34
  const DROP: Record<string, Vec2> = {
    north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0],
  }
  const faces: Vec2[][] = []
  const fallsAt = spec.landmarks.filter((l) => l.kind === 'falls').map((l) => l.at)
  for (const cliff of spec.cliffs) {
    const lip = spline(cliff.points, 10)
    const drop = DROP[cliff.drop]
    const normalAt = (i: number): Vec2 => {
      const a = lip[Math.max(0, i - 1)]
      const b = lip[Math.min(lip.length - 1, i + 1)]
      const len = dist(a, b) || 1
      let n: Vec2 = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
      if (n[0] * drop[0] + n[1] * drop[1] < 0) n = [-n[0], -n[1]]
      return n
    }
    // A scarp dies away at both ends rather than stopping.
    const heightAt = (i: number) => Math.sin((i / (lip.length - 1)) * Math.PI) ** 0.55
    features.push({
      layer: 'cliff', kind: 'polyline', points: lip, style: 'cliff',
      name: cliff.name, minZoom: LOD.district,
    })
    faces.push([
      ...lip,
      ...lip.map((q, i) => {
        const n = normalAt(i)
        const h = FACE * heightAt(i)
        return [q[0] + n[0] * h, q[1] + n[1] * h] as Vec2
      }).reverse(),
    ])
    // Hachures: short strokes down the face, long and short by turns.
    const trng = rng.fork(`cliff:${cliff.id}`)
    let run = 0
    let long = true
    for (let i = 1; i < lip.length; i++) {
      run += dist(lip[i - 1], lip[i])
      if (run < 11) continue
      run = 0
      long = !long
      // Leave the Falls clear; water goes over there, not rock.
      if (fallsAt.some((f) => dist(f, lip[i]) < 34)) continue
      const n = normalAt(i)
      const len = FACE * heightAt(i) * (long ? trng.range(0.8, 1.0) : trng.range(0.4, 0.58))
      if (len < 5) continue
      const skew = trng.gauss(0, 0.1)
      features.push({
        layer: 'clifftick', kind: 'polyline', style: 'clifftick', minZoom: LOD.district,
        points: [
          lip[i],
          [lip[i][0] + (n[0] - n[1] * skew) * len, lip[i][1] + (n[1] + n[0] * skew) * len],
        ],
      })
    }
  }

  // The Falls: white water laid square across the river where it goes over.
  if (options.river?.length) {
    const river = options.river
    for (const at of fallsAt) {
      let k = 0
      for (let i = 1; i < river.length; i++) if (dist(river[i], at) < dist(river[k], at)) k = i
      const a = river[Math.max(0, k - 1)]
      const b = river[Math.min(river.length - 1, k + 1)]
      const len = dist(a, b) || 1
      const t: Vec2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
      const n: Vec2 = [-t[1], t[0]]
      const half = 24
      // The lip, then three thinner lines of broken water below it.
      for (const [offset, width, reach] of [[0, 11, 1], [16, 5, 0.86], [27, 4, 0.7], [37, 3, 0.5]] as const) {
        const c: Vec2 = [river[k][0] + t[0] * offset, river[k][1] + t[1] * offset]
        features.push({
          layer: 'falls', kind: 'polygon', style: 'falls', minZoom: LOD.district,
          points: thicken(
            [
              [c[0] - n[0] * half * reach, c[1] - n[1] * half * reach],
              [c[0] + n[0] * half * reach, c[1] + n[1] * half * reach],
            ],
            width,
          ),
        })
      }
    }
  }

  // ------------------------------------------------------- arterials, first --
  const { roads, exits } = generateRoads(spec, nuclei, districts, landmarkAt, rng.fork('roads'))

  // A road stops at the precinct wall. You do not drive through a college — and
  // the Bend's own nucleus centre sits inside these walls, so without this every
  // arterial on the island would start in the middle of the College's lawns.
  const precincts = compounds.map((c) => c.outline)
  // The narrows: inside each circle a road keeps its line and loses its width.
  const narrows = (spec.narrows ?? []).map((n) => {
    const disc: Vec2[] = []
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2
      disc.push([n.at[0] + Math.cos(a) * n.radius, n.at[1] + Math.sin(a) * n.radius])
    }
    return { n, disc }
  })
  const bandsOf = (road: (typeof roads)[number]): Vec2[][] => {
    // thickenPath, not thicken: a ring road is a closed concave loop, and
    // offsetting one of those in a single pass turns it into a filled disc.
    let bands = thickenPath(road.points, road.width)
    for (const { n, disc } of narrows) {
      if (!road.points.some((p) => dist(p, n.at) < n.radius + 400)) continue
      const width = Math.min(n.width, road.width)
      bands = [
        ...bands.flatMap((b) => cutOut(b, disc)),
        ...thickenPath(road.points, width).flatMap((b) => clipTo(b, disc)),
      ]
    }
    return bands
  }
  const corridors = roads.flatMap((road) =>
    bandsOf(road).flatMap((band) => {
      if (!precincts.length) return [{ road, band }]
      return subtractAll(band, precincts)
        .filter((p) => polyArea(p) > 200)
        .map((p) => ({ road, band: p[0] }))
    }),
  )

  const obstacles: Vec2[][] = corridors.map((c) => c.band)
  for (const h of hollows) obstacles.push(h.blob)
  for (const c of compounds) obstacles.push(c.outline)
  for (const face of faces) obstacles.push(face)
  for (const extra of options.obstacles ?? []) obstacles.push(extra)

  // ------------------------------------------- fabric, inside what is left --
  //
  // Two passes, and both accumulate. Every village subtracts everything already
  // built before laying its own streets, so no two ever put buildings on the
  // same ground. Order is the order in `city.yaml`, which reads as the order of
  // absorption: the older village keeps its grain and the newer one builds
  // around it.
  //
  // Cores all go down before any fringe does. A skirt must not overwrite a
  // neighbour's town centre just because it was processed first.
  let blockCount = 0
  let buildingCount = 0
  let parcelCount = 0

  const districtOf = new Map(districts.map((d) => [d.spec.id, d]))
  // Rolled once per village and shared by its core and its skirt, so a grid
  // keeps one angle throughout.
  const gridAngles = new Map(
    nuclei.map((n) => [n.spec.id, rng.fork(`grid:${n.spec.id}`).range(0, Math.PI / 2)]),
  )
  const taken: Vec2[][] = [...obstacles]

  const layFabric = (
    parcel: Poly,
    n: (typeof nuclei)[number],
    d: District,
    opts: { density: number; character: StreetCharacter; lot: number; keep: number },
    frng: Rng,
  ) => {
    const fabric = generateFabric({
      parcel,
      character: opts.character,
      density: opts.density,
      gridAngle: gridAngles.get(n.spec.id) ?? 0,
      focus: n.spec.at,
      rng: frng,
    })
    for (const block of fabric.blocks) {
      if (block.length < 3) continue
      blockCount++
      features.push({
        layer: 'block', kind: 'polygon',
        points: rough.ring(block, ROUGH.block.amp, ROUGH.block.step),
        style: 'block', district: d.spec.id, minZoom: LOD.blocks,
        shade: shadeAt(block[0]),
      })
      for (const lot of footprints(block, opts.lot, frng)) {
        if (opts.keep < 1 && !frng.chance(opts.keep)) continue
        buildingCount++
        features.push({
          layer: 'building', kind: 'polygon',
          points: rough.ring(lot, ROUGH.building.amp, ROUGH.building.step),
          style: `roof:${d.spec.id}`, district: d.spec.id, minZoom: LOD.buildings,
          shade: shadeAt(lot[0]),
        })
      }
    }
  }

  const diag: Record<string, Record<string, number>> = {}
  for (const n of nuclei) {
    const d = districtOf.get(n.spec.district)
    if (!d) continue
    const nrng = rng.fork(`core:${n.spec.id}`)
    const parcels = subtractAll(n.blob, taken)
    // How much of each village's ground survives everything carved out of it.
    // Free to compute, and it is the number that exposed the ring-road bug: the
    // Red Line was keeping 5% of its ground while every other village kept
    // 51-83%, and nothing else in the output made that visible.
    const blob = polyArea([n.blob])
    const survived = parcels.reduce((a, p) => a + polyArea(p), 0)
    diag[n.spec.id] = {
      blobHa: Math.round(blob / 100) / 100,
      survivedHa: Math.round(survived / 100) / 100,
      survivedPct: Math.round((survived / Math.max(1, blob)) * 100),
      parcels: parcels.filter((p) => polyArea(p) >= MIN_PARCEL_AREA).length,
    }
    for (const parcel of parcels) {
      if (polyArea(parcel) < MIN_PARCEL_AREA) continue
      parcelCount++
      layFabric(parcel, n, d, {
        density: densityAt(parcel[0][0] ?? n.spec.at, nuclei),
        character: n.spec.character,
        lot: LOT_AREA,
        keep: 1,
      }, nrng)
    }
    taken.push(n.blob)
  }

  // The suburban skirt: the same fabric at a fraction of the density, with most
  // plots left unbuilt. This is what replaces a city boundary — the built ground
  // thins until it is indistinguishable from farmland.
  for (const n of nuclei) {
    const d = districtOf.get(n.spec.district)
    if (!d || n.spec.radius <= 400) continue
    const frng = rng.fork(`fringe:${n.spec.id}`)
    for (const parcel of subtractAll(n.fringe, taken)) {
      if (polyArea(parcel) < MIN_PARCEL_AREA * 3) continue
      layFabric(parcel, n, d, {
        density: (n.spec.density ?? 1) * 0.16,
        character: n.spec.character === 'grid' ? 'grid' : 'garden',
        lot: LOT_AREA * 0.9,
        keep: 0.34,
      }, frng)
    }
    taken.push(n.fringe)
  }

  // ----------------------------------------------- roadways, over the top --
  for (const { road, band } of corridors) {
    features.push({
      layer: 'roadway', kind: 'polygon',
      points: rough.ring(band, ROUGH.roadway.amp, ROUGH.roadway.step),
      style: road.style === 'ring' ? 'ringway' : 'roadway', name: road.name,
      minZoom: LOD.roadway,
    })
  }

  // ------------------------------------------------- the precincts, drawn --
  let rangeCount = 0
  for (const c of compounds) {
    features.push({
      layer: 'precinct', kind: 'polygon',
      points: rough.ring(c.outline, ROUGH.district.amp * 0.5, ROUGH.district.step),
      style: 'precinct', name: c.spec.name, district: c.spec.district,
      minZoom: LOD.district, canon: true,
    })
    c.courts.forEach((court, i) => {
      features.push({
        layer: 'court', kind: 'polygon',
        points: rough.ring(court, ROUGH.block.amp * 0.6, ROUGH.block.step),
        style: c.courtStyles?.[i] ?? 'court', name: c.courtNames?.[i], district: c.spec.district,
        minZoom: LOD.blocks,
      })
    })
    c.ranges.forEach((range, i) => {
      rangeCount++
      features.push({
        layer: 'range', kind: 'polygon',
        points: rough.ring(range, ROUGH.building.amp * 0.6, ROUGH.building.step),
        style: 'range', name: c.rangeNames?.[i], district: c.spec.district, minZoom: LOD.blocks,
      })
    })
    if (c.keep) {
      features.push({
        layer: 'keep', kind: 'polygon',
        points: rough.ring(c.keep, ROUGH.building.amp * 0.5, ROUGH.building.step),
        style: 'keep', district: c.spec.district, minZoom: LOD.district,
      })
    }
    c.towers.forEach((tower, i) => {
      features.push({
        layer: 'keep', kind: 'polygon', points: tower,
        style: 'keep', name: c.towerNames?.[i], district: c.spec.district, minZoom: LOD.district,
      })
    })
    features.push({
      layer: 'wall', kind: 'polygon',
      points: rough.ring(c.wall, ROUGH.district.amp * 0.4, ROUGH.district.step * 0.7),
      style: 'wall', district: c.spec.district, minZoom: LOD.district,
    })
  }

  // -------------------------------------------------------------- landmarks --
  for (const l of spec.landmarks) {
    features.push({
      layer: 'landmark', kind: 'point', points: [l.at], style: 'landmark',
      name: l.name, kindHint: l.kind, canon: !l.invented,
      minZoom: Math.max(l.minZoom ?? 0, LOD.cityLandmarks), secret: l.secret,
    })
  }
  features.push({
    layer: 'landmark', kind: 'point', points: [spec.center], style: 'landmark',
    // The capital is labelled at every zoom. It is not a large landmark, it is
    // a different order of thing, and it should never be off the map.
    name: spec.name, canon: true, rank: 'capital',
  })

  const all: Vec2[] = builtUp.flatMap((p: Poly) => p[0])
  return {
    diag,
    bounds: bbox(all.length ? all : [[-1500, -1500], [1500, 1500]]),
    features,
    exits,
    stats: {
      districts: districts.length,
      villages: nuclei.length,
      parcels: parcelCount,
      blocks: blockCount,
      buildings: buildingCount,
      landmarks: spec.landmarks.length,
      ranges: rangeCount,
    },
  }
}
