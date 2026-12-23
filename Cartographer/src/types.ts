/**
 * The two data models this project keeps deliberately separate.
 *
 *   1. The *spec* — authored canon. Hand-edited YAML, small, stable, and the
 *      only thing a human ever touches.
 *   2. The *IR* — generated geometry. Derived from spec + seed, thrown away
 *      and rebuilt on every change.
 *
 * The renderer is only ever allowed to see the IR. That boundary is what lets
 * an SVG renderer be swapped for a WebGL one without the generator noticing.
 */

export type Vec2 = [number, number]

/** A polygon with holes: ring 0 is the outer boundary, any others are holes.
 *  Carving ring roads out of a district produces exactly this, so parcels
 *  cannot be modelled as a bare ring without double-filling the interior. */
export type Poly = Vec2[][]

// ---------------------------------------------------------------- authored --

/** How a district's streets want to be laid out. Drives seed-point placement. */
export type StreetCharacter = 'grid' | 'radial' | 'tangled' | 'garden'

export type LandmarkKind =
  | 'castle' | 'monument' | 'civic' | 'market' | 'tavern' | 'shop'
  | 'guild' | 'college' | 'library' | 'well' | 'board' | 'depot'
  | 'gate' | 'cave' | 'falls' | 'fort' | 'station' | 'house' | 'manor'
  | 'inn' | 'school' | 'ruin' | 'tree' | 'cliff' | 'port' | 'village'
  | 'lake' | 'signpost'

export interface DistrictSpec {
  id: string
  name: string
  /** A road ringing the district — the Red Line's defining feature. */
  ringRoad?: { name: string; style?: string }
  /** Theme key for the district fill. Defaults to the district id. */
  style?: string
  /** Hidden from the public map, but still generated. */
  secret?: boolean
  /** Documentation flag: this district is not named in the source at all. */
  invented?: boolean
}

/**
 * An absorbed village, and the unit the city is actually built from.
 *
 * New Squishnesta grew by swallowing the farm villages around it rather than
 * expanding in rings, so it has nine or ten old centres and no single one. Each
 * nucleus carries its own street character — which is why the quarter rebuilt
 * after the rising is on a hard grid while its neighbours are a tangle.
 */
export interface NucleusSpec {
  id: string
  name: string
  /** Which modern district this old village now counts as part of. */
  district: string
  at: Vec2
  /** How far its built-up ground reaches. */
  radius: number
  character: StreetCharacter
  /** Streets per unit area. Default 1. */
  density?: number
  /** How ragged its edge is, 0..1. Default 0.22. */
  roughness?: number
}

/**
 * Ground that cannot be built on: the hollows over the cave system where the
 * city has subsided, and the old river scars that still flood.
 */
export interface VoidSpec {
  id: string
  name?: string
  at: Vec2
  radius: number
  /** 'hollow' subsides, 'marsh' floods, a 'green' is common ground and a
   *  'square' is paved. Only affects styling. */
  kind?: 'hollow' | 'marsh' | 'green' | 'square'
}

/**
 * An escarpment. `points` run along the lip; the ground falls away on the
 * `drop` side. The Castle stands on one, and the river goes over it.
 */
export interface CliffSpec {
  id: string
  name?: string
  points: Vec2[]
  drop: 'north' | 'south' | 'east' | 'west'
}

export interface LandmarkSpec {
  id: string
  name: string
  kind: LandmarkKind
  at: Vec2
  /** Below this zoom the landmark's label is suppressed. Default 0.6. */
  minZoom?: number
  secret?: boolean
  /** Not in the campaign vault. A canon-only map leaves it off. */
  invented?: boolean
}

export interface RiverSpec {
  name: string
  width: number
  /** Control points for a Catmull-Rom spline. Run them past the city edge so
   *  the river exits frame, as the source insists it does. */
  points: Vec2[]
}

export interface RoadSpec {
  name: string
  /** Landmark or village ids, or bare coordinates, threaded together in order. */
  via: (string | Vec2)[]
  style?: string
  /** Corridor width in metres. Authored roads default to 22. */
  width?: number
}

/**
 * The College's front: Evocation's hallway runs on past its spire toward the
 * Castle and splits three ways — out to the City, where the amphitheatre is; on
 * to the reading room and the offices; and down to the dungeons.
 */
export interface WingSpec {
  /** How far the hallway runs on past the spire, in metres. */
  length: number
  /** Width of the hallway range. */
  width: number
  /** Length of the range it meets: the reading room and the offices. */
  front: number
  /** Which side of the hallway the front range runs to: 1 or -1. */
  frontSide: number
  /** Radius of the amphitheatre, on the other side. 0 for none. */
  amphitheatre: number
}

/**
 * A planned institutional precinct — walled, formal, and laid out rather than
 * grown. Ordinary street fabric is kept out of it entirely.
 */
export interface CompoundSpec {
  id: string
  name: string
  /**
   * How the precinct is laid out. `quads` is a grid of quadrangles, `keep` is
   * the same with one great structure the rest gives way to, and `hexagon` is
   * the College: six spires round a single shared quad.
   */
  kind?: 'quads' | 'keep' | 'hexagon'
  /** District the precinct counts as part of. */
  district: string
  at: Vec2
  radius: number
  /** Landmark id of the one great structure inside, if any. */
  keep?: string
  /** Landmark id of the way in. The College's archway. */
  gate?: string
  /**
   * Hexagon only: the school at each corner, from the corner that points along
   * `angle` and on clockwise as seen on the map.
   */
  spires?: string[]
  /** Hexagon only: a wing run on past the first corner. See `WingSpec`. */
  wing?: WingSpec
  /** Degrees. Omit to let the seed choose the axis. */
  angle?: number
  quadSize?: number
  keepSize?: number
  wallWidth?: number
}

export interface CitySpec {
  name: string
  seed: number
  population: number
  center: Vec2
  /** Nominal extent. The real edge is noisy — there are no walls. */
  radius: number
  /** Higher = the city thins out faster toward the edge. */
  densityFalloff: number
  /** How ragged the city edge is, 0..1. */
  edgeNoise: number
  river?: RiverSpec
  districts: DistrictSpec[]
  nuclei: NucleusSpec[]
  voids: VoidSpec[]
  compounds: CompoundSpec[]
  cliffs: CliffSpec[]
  landmarks: LandmarkSpec[]
  roads?: RoadSpec[]
  /**
   * Places where every road is pinched to an alley — the canon's "narrow
   * alley" between the College and the Castle. Inside the circle a road keeps
   * its line but not its width, and the fabric builds up to it.
   */
  narrows?: NarrowsSpec[]
}

export interface NarrowsSpec {
  id: string
  at: Vec2
  radius: number
  /** Corridor width inside the circle, in metres. */
  width: number
}

// ---------------------------------------------------------------------- IR --

export type LayerName =
  // Region
  | 'wild' | 'farmland' | 'field' | 'forest' | 'canopy' | 'sea' | 'shallows' | 'peak'
  | 'lane' | 'laneline' | 'waterline' | 'railbed' | 'rail' | 'railstop' | 'settlement'
  | 'place'
  // City
  | 'boundary' | 'district' | 'hollow' | 'water' | 'block' | 'building'
  | 'precinct' | 'court' | 'range' | 'keep' | 'wall' | 'roadway'
  | 'cliff' | 'clifftick' | 'falls'
  // Overlay
  | 'landmark'

export interface Feature {
  layer: LayerName
  kind: 'polygon' | 'polyline' | 'point'
  points: Vec2[]
  /** Key into the theme. */
  style: string
  name?: string
  /** Owning district id, for hover and filtering. */
  district?: string
  kindHint?: LandmarkKind
  /**
   * True when the name comes from the original source documents rather than
   * from this project's extrapolation. Drives the "canon only" label filter, so
   * a GM can hand out a map carrying nothing they did not write.
   */
  canon?: boolean
  /**
   * Label treatment. A regional capital is not a large landmark, it is a
   * different order of thing, and should not share type with a market town.
   */
  rank?: 'capital' | 'town' | 'area' | 'water'
  /** Where an area or water name should run, if it follows something. */
  along?: Vec2[]
  /**
   * Quantised relief shade, roughly -3..+3. Baked at generation and used to
   * tint the feature's fill, so slopes read without any runtime lighting.
   */
  shade?: number
  /** Zoom band this feature is drawn in. Absent = always. */
  minZoom?: number
  maxZoom?: number
  secret?: boolean
}

export interface MapIR {
  diag?: Record<string, unknown>
  name: string
  /** What the initial view fits — the City, not the whole Shire. */
  bounds: { min: Vec2; max: Vec2 }
  /** Full extent, so zoom-out limits and culling cover the region. */
  worldBounds?: { min: Vec2; max: Vec2 }
  features: Feature[]
  /** Generation telemetry, surfaced in the HUD. */
  stats: Record<string, number>
}

// ------------------------------------------------------------------ region --

export interface CoastSpec {
  at: Vec2
  /** Degrees; the direction the coastline runs. */
  bearing: number
  roughness: number
  shallows: number
}

/** High, wet, unfarmed ground. Unnamed: the vault does not mention it. */
export interface MoorSpec {
  at: Vec2
  radius: number
  roughness: number
}

/** Mountains, as a line of drawn peaks. `width` is the depth of the range. */
export interface RangeSpec {
  id: string
  width: number
  points: Vec2[]
}

/** A lake the story has stood beside. `label` describes it; it has no name. */
export interface LakeSpec {
  id: string
  label?: string
  at: Vec2
  /** Half-axes, east-west and north-south. */
  size: [number, number]
}

/** A place off the edge of the sheet, and the way to it. */
export interface SignpostSpec {
  id: string
  name: string
  at: Vec2
  /** Compass bearing it lies on, in degrees. */
  bearing: number
  note?: string
}

export interface RegionRiverSpec {
  name: string
  /** What old maps and old people still call it. */
  formerName?: string
  widthAtSource: number
  /** Width where it passes the origin. Sets how fast it broadens. */
  widthAtCity?: number
  widthAtMouth: number
  /** Control points coming down out of the boglands to the loop. */
  approach: Vec2[]
  /**
   * The oxbow. The meander here was so wide the land inside it was nearly an
   * island, held on by a neck of gravel; the Court closed the neck. `entry` and
   * `exit` are bearings in degrees, and the channel always takes the long way
   * between them — the short way is the neck.
   */
  loop?: { at: Vec2; radius: number; entry: number; exit: number }
  /** Control points from the loop out to the sea. */
  exit: Vec2[]
}

export interface SettlementSpec {
  id: string
  /** Null for the unnamed farm settlements the source only describes in bulk. */
  name: string | null
  at: Vec2
  size: number
  /** Authored rank. Defaults to a village. */
  kind?: 'town' | 'village'
  /** Move it onto the generated coastline, wherever that turned out to run. */
  snap?: 'coast'
  /** Named in the campaign vault. */
  canon?: boolean
}

/** A water the story has stood beside, drawn where it was described. */
export interface StreamSpec {
  id: string
  name?: string
  width: number
  points: Vec2[]
}

/** A waypoint: a settlement or landmark id, `city`, or a bare coordinate. */
export type Waypoint = string | Vec2

export interface RailLineSpec {
  name?: string
  via?: Waypoint[]
  to: Waypoint
}

export interface RegionRoadSpec {
  name?: string
  via: Waypoint[]
  width?: number
}

export interface RegionLandmarkSpec {
  id: string
  name: string
  kind: LandmarkKind
  at: Vec2
}

/** A wood the story has named, drawn where it is put rather than scattered. */
export interface GroveSpec {
  id: string
  /** Drawn as a style of its own: `candy` for the Munchkin candy forests. */
  style: string
  at: Vec2
  radius: number
}

export interface RegionSpec {
  name: string
  seed: number
  population: number
  settledRadius: number
  extent: number
  coast: CoastSpec
  moor: MoorSpec
  ranges: RangeSpec[]
  lakes: LakeSpec[]
  signposts: SignpostSpec[]
  river: RegionRiverSpec
  rail?: {
    name: string
    /** Landmark id where the courses terminate in the City. */
    hub: string
    /** District id of a works served by a short spur. */
    works?: string
    /** How many lines to lay by compass sector, when none are authored. */
    trunks: number
    haltRadius: number
    /** Authored lines. When present these replace the sector heuristic. */
    lines?: RailLineSpec[]
  }
  settlements: SettlementSpec[]
  streams: StreamSpec[]
  landmarks: RegionLandmarkSpec[]
  roads: RegionRoadSpec[]
  /** Coarse elevation control points, in metres. Drives the relief shading. */
  relief: { at: Vec2; height: number }[]
  /** How thickly the countryside is settled, by rank. */
  villages: { towns: number; villages: number; farmsteads: number }
  /** How many tributaries branch off the main river. */
  tributaries: number
  /** Scattered woodland. */
  woods: number
  /** Authored woods: the Munchkin candy forests. */
  groves: GroveSpec[]
  fields: { perSettlement: [number, number]; strip: [number, number] }
}
