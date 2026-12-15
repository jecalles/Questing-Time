/**
 * Composes the Shire and the City into a single map.
 *
 * The order resolves a circular dependency. Water belongs to the region — the
 * Squish rises on the Forest's margin and its tributaries branch across the
 * Shire — but the City must carve its streets around every one of them, while
 * the region needs the City's arterial bearings to know where its lanes go.
 *
 * Water depends on neither, so it is built first, handed to the City as
 * obstacles, and handed back to the region already made. Getting this order
 * wrong is not a subtle failure: the City cheerfully builds houses in streams
 * it has never been told about.
 *
 * The coast goes before even the water, because a river has to know where the
 * sea starts in order to stop there.
 */

import type { CitySpec, MapIR, RegionSpec, Vec2 } from '../types'
import { makeRng } from './rng'
import { generateCity } from './pipeline'
import { buildWaters, generateRegion } from './region'
import { makeRelief } from './relief'
import { buildCoast } from './terrain'

export function generateWorld(region: RegionSpec, city: CitySpec): MapIR {
  const seed = makeRng(region.seed)
  const coast = buildCoast(region.coast, region.extent, seed.fork('coast'))
  const waters = buildWaters(region, coast, seed.fork('waters'))
  // Relief, like water, depends on neither half of the map — so it is built up
  // front and both the City and the Shire shade against the same landform.
  const relief = makeRelief(region.relief, seed.fork('relief'))
  const cityResult = generateCity(city, {
    obstacles: waters.bands,
    river: waters.river.line,
    shadeAt: (p) => relief.shadeAt(p),
  })

  // Places in the City that the Shire needs to find: where the lines converge,
  // and anything a line or a road is authored to pass.
  const cityPlaces = new Map<string, Vec2>(city.landmarks.map((l) => [l.id, l.at]))
  const cityNames = new Map<string, string>(city.landmarks.map((l) => [l.id, l.name]))

  const regionResult = generateRegion(region, {
    exits: cityResult.exits,
    coast,
    waters,
    relief,
    cityPlaces,
    cityNames,
    railHub: cityPlaces.get(region.rail?.hub ?? ''),
    railWorks: city.nuclei.find((n) => n.district === region.rail?.works)?.at,
  })

  const e = regionResult.extent
  return {
    name: city.name,
    // Fit opens on the City; the Shire is there when you zoom out.
    bounds: cityResult.bounds,
    worldBounds: { min: [-e, -e], max: [e, e] },
    diag: cityResult.diag,
    features: [...regionResult.features, ...cityResult.features],
    stats: { ...regionResult.stats, ...cityResult.stats },
  }
}
