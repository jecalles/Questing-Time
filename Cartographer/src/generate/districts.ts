/** District ground: whatever the old villages inside it add up to. */

import type { CitySpec, DistrictSpec, Poly, Vec2 } from '../types'
import { centroid, polyArea } from './geometry'
import { districtArea, type Hollow, type Nucleus } from './nuclei'

export interface District {
  spec: DistrictSpec
  /** May be several pieces — a district is a merger, not a shape. */
  polygon: Poly
  pieces: Poly[]
  centre: Vec2
  area: number
}

export function partition(spec: CitySpec, nuclei: Nucleus[], hollows: Hollow[]): District[] {
  const out: District[] = []
  for (const d of spec.districts) {
    const pieces = districtArea(nuclei, d.id, hollows).filter((p) => p.length && p[0].length >= 3)
    if (!pieces.length) continue
    const largest = pieces.reduce((a, b) => (polyArea(a) >= polyArea(b) ? a : b))
    out.push({
      spec: d,
      polygon: largest,
      pieces,
      centre: centroid(largest[0]),
      area: pieces.reduce((sum, p) => sum + polyArea(p), 0),
    })
  }
  return out
}
