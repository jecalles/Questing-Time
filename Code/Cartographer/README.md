# Squishnesta Cartographer

A data-driven procedural map generator for **New Squishnesta and
Squishnestashire**. You edit the canon in YAML; the map regenerates in the
browser as you save.

It is one continuous map, not two. The City has no walls and no border — the
source is explicit that it "just becomes less dense" — so a separate regional
map would have had to invent an edge that canon denies. Instead the same
coordinate space carries outward: the City's arterials become country lanes,
its density falloff keeps going as farmland thinning out, and the river it
straddles runs on to the edges of the map. Zoom out and the City generalises
into a single built-up mass in the middle of Squishnestashire; zoom in and it
resolves back into streets and roofs.

```bash
npm install
npm run dev
```

## Where the canon comes from

The map follows the campaign vault that this folder sits in,
[Questing Time!](../../README.md), as built on 2026-12-23. For anything with a number in it, the vault's
[Map Data](../../Lore/Map%20Data.md) wins: it says what is fixed, what is measured
and what is still open. `data/city.yaml` and `data/region.yaml` each open
with the spatial facts the vault actually states and mark everything else as
invented. [new-squishnesta-history.md](new-squishnesta-history.md) says how
those facts were turned into a layout. The short version:

- **Seaside** is on the one coast, about 320 km **south-west**. The Seaside Line
  runs off that edge of the sheet, past a signpost.
- The **Sharp Forest** is about 4,300 km **east-north-east**, behind mountains
  that are nearly as far. It gets a signpost too. The road there passes the last
  farm and the **giant geese's lake**, which is on its north side.
- The **River Squish** (once Brightwater) runs from **south to north**, off both
  edges of the sheet. Where it rises and where it ends are open.
- A **scarp** runs through the middle of town. The **Castle** stands on its lip,
  the river goes over it at the **Falls** beside the Castle, and the mouth of
  the **UKaves** is at its foot. The **College** — six spires round one quad —
  abuts the Castle on the high ground, with the Tanners, the Financial District
  and the Whitecourse west of it along the hill.
- The General Market, the Commons and the Tavern cluster across the river, and
  **the Red Line** lies south-east of them inside its ring of red brick, with
  its half-disused depot on the edge furthest from the Castle.
- The city still grew by **swallowing villages** — Munchkinland's — rather than
  in rings, which is why `data/city.yaml` is a list of `nuclei` rather than a
  centre and a radius.
- **Hamlet** is a long day's walk north-west, 27 km as drawn, on the corner of a
  brook, and has no rail line: the lines run radially out of the Train Station
  and Hamlet sits in the gap between two of them.

## The idea

Four things are kept strictly separate, because collapsing any two of them is
what makes generators like this unusable after week one:

| Layer | Lives in | Who edits it |
|---|---|---|
| **Authored canon** | `data/city.yaml`, `data/region.yaml` | You, by hand |
| **Generated geometry** | in memory, rebuilt every load | Nobody — it is derived |
| **Style** | `data/theme.json` | You, by hand |
| **Rendering** | `src/render/` | Only ever sees the geometry, never the canon |

Generation is **seeded and forkable**. Each village draws from its own derived
random stream, so editing one changes that one and nothing else.
Verified: changing one district's density altered that district's block count
and left all six others byte-identical. Without this, every edit reshuffles the
whole city and "watch it update live" is worthless.

## Pipeline order

The order is the opposite of the obvious one, and that is the point:

```
boundary → river → districts → ARTERIAL ROADS → parcels → street fabric → blocks → buildings
```

Roads are generated **before** any fabric. Their corridors and the river are
subtracted from each district, leaving **parcels**; fabric is then grown inside
those parcels. So roads *bound* the street layout rather than being drawn over
the top of it. Draw them last and they read as connection lines on a graph —
which is exactly what they looked like before this ordering.

### The rail lines

Canon: abjurative runes on the cars and on the rails repel each other, and a
push of evocation moves the cars along. The lines run **radially** out of the
City with little or no connection between villages, on purpose — it keeps the
villages from organising. They converge on the **Train Station**; there is a
**Seaside** line; and a rusted depot on the Red Line's far edge is where the
Bootleggers cut cars off the College's trains.

So the lines are authored, in `rail.lines` in `data/region.yaml`: one
south-west to Seaside, which `continues` off the map, one round the east side of town past the Red Line Depot, and the rest
to invented country depots. Each is a waypoint list — a settlement id, a City
landmark id, or a coordinate. None runs over Castle hill, and none goes to
Hamlet.

A car held off its rail needs no ford and no gradient, so a line is laid
straight across whatever is in the way. Beside roads that wind round every bog
and stream the lines read as ruled, and the network is legible without a
legend. A line is never bent toward a village: it has a **halt** where it
happens to pass one, set on the line at the nearest point.

Without `rail.lines` the generator falls back to choosing termini by **compass
sector** — one sector per line, best candidate in each — rather than greedily,
so no quarter of Squishnestashire goes unserved.

Lines are drawn as a **white bed with dark ties** — the standard railway
symbol, and the thing that survives being read across a busy quilt of fields.

> Do not measure road wander with path-length over straight-line distance. A
> road with a wide, gentle S in it scores about 1.00, the same as a ruler. Road
> offsets are a random *walk* so they develop long meanders rather than buzzing
> about the straight line; judge the result by eye.

### Fading out, rather than stopping

Three things ease the City into Squishnestashire instead of ending it, on top of the
suburban fringe:

- **Field size follows distance from the market.** Small intensive plots close
  in, large arable blocks further out — which is how it historically worked, and
  it does the visual easing for free.
- **Farming thins to nothing at the rim.** Past a point fields simply stop being
  generated and the ground shows through, so the mapped country has no edge.
- **The country's own outline is drawn three times**, at 1.30x, 1.18x and 1.08x
  the settled radius, each fainter than the last. One polygon leaves a hard line
  where Squishnestashire stops and unmapped country begins, and there is no such line
  on the ground — settlement just runs out.
- **Field roads and farm tracks** scatter through the outskirts: stubs of
  streets that never became streets.

### Region: towns, water and land

Squishnestashire is not the city repeated at a larger scale. Three things shape it:

- **A land quality field.** One noise field decides where the good ground is.
  Villages settle it, arable crops grow on it, and woods take what is left.
  Without something like this a region comes out evenly settled in every
  direction, which is the giveaway that it was generated rather than farmed.
- **Tributaries.** The Squish branches, and settlement hangs off the
  branching — a ford here, a mill there, a market town where two waters meet.
  Confluences are spread by distance along the river and kept well clear of the
  City: it has one river, and it is named. Waters the story has stood beside —
  Hamlet's brook — are authored under `streams` and drawn where described.
- **A settlement hierarchy.** Market towns anchor the region; parishes gather
  round them at roughly a village's spacing; farmsteads fill in the rest.

Roads follow that hierarchy rather than radiating. High roads join the city to
its market towns *and the towns to each other*, so there are cross-country
routes that never touch the city. Local lanes then grow outward from whatever is
already connected, nearest first — which is how a lane network actually
accretes, and it branches into trees hanging off each town instead of one
straight line with every settlement threaded onto it.

Roads have two representations. A 30 m lane is a quarter of a pixel wide with
all of Squishnestashire on screen, so from far out they draw as screen-width **lines** and only become
real **corridors** once a corridor is wide enough to see.

**Water does not do the handover — it draws as both, always.** Swapping line for
band at a threshold looked like the same trick and was not: a 13 m brook's band
stays under a pixel wide until you are deep into the City, so just above the
handover the smaller waterways went missing entirely. Both representations are
now unconditional. The line holds a brook when its band has collapsed to
nothing, and vanishes under the band the moment the band is wide enough to cover
it. It costs one thin stroke per stream.

`waterline` also sits **beneath** the built fabric with `water`, not after
`building`. It was drawing streams over the top of the city.

### The network shape

A **Gabriel graph** over the villages: two are joined unless a third sits
between them. That is how footpaths become lanes become arterials, and it gives
loops, triangles and dead ends without ever producing a wheel.

Earlier versions used radial spokes and concentric orbitals, and before that a
spanning tree. Both were wrong for the same reason — they assume a centre. This
city does not have one, so its roads are the tracks *between* the places it
swallowed.

Arterials that leave town report **where and at what heading**, and Squishnestashire's
lanes start on those exact points. Starting them at a nominal radius instead
leaves a visible seam where one network stops and another begins.

## Scale, and what lies off the sheet

The vault's [Map Data](../../Lore/Map%20Data.md) gives Hamlet as **a long day's walk
north-west**, 25 to 30 km at 315 degrees, and the main farm country as 30 to
60 km round the City. The map uses 27 km and 30 km. The near end of that range
keeps Hamlet and the geese's lake on one sheet that can still be read.

Seaside (225 degrees, about 320 km) and the Sharp Forest (67.5 degrees, about
4,300 km) are far too distant for it. `signposts` in `data/region.yaml` says
where each post stands, which way it points and what it says. The sheet is
landscape, with the City west of centre, so that the line to one and the road to
the other both have room to leave.

Two earlier versions had this wrong, and Map Data lists the old facts to drop.
The first put the coast 34 km north and the Forest across the south. The second
followed Session Ten and pointed west-north-west, with mountains down that edge;
the GM has since corrected the direction. The moor and the mountains those
versions drew are gone.

Deliberately absent: **Old Squishnesta**. The source says nobody knows its fate
and some doubt it existed at all. Placing ruins would invent a fact rather than
a coordinate, so `data/region.yaml` notes where to add it if you want it.

## Editing the canon

`data/city.yaml` marks clearly what is **canon** (named in the source books) and
what is **invented** (coordinates, district shapes, compass orientation). The
source gives almost no geometry — only a handful of spatial facts, all listed at
the top of the file. Districts flagged `invented: true` exist purely to give the
unnamed parts of the city something to be; rename or delete them freely.

Each district has a `character`, which drives seed-point placement:

| Character | Point placement | Reads as |
|---|---|---|
| `tangled` | uniform random, unrelaxed | cramped, irregular — the Red Line |
| `grid` | rotated lattice | functional, repetitive — Light Industrial |
| `garden` | sparse + Lloyd-relaxed | large, even, rounded — the Whitecourse |
| `radial` | concentric rings | deferential to a centre — the hill the Castle stands on |

One algorithm serves all four: scatter seed points, take their Voronoi, read the
cell edges as streets and the cells as blocks. Only the *placement strategy*
changes. Measured "boxiness" (share of perimeter in a cell's four longest edges)
came out `grid` 0.91 → `tangled` 0.86–0.89 → `radial` 0.82 → `garden` 0.76,
which is the intended ordering.

> **Gotcha if you tune `grid`:** a square lattice is a *degenerate* case for
> Voronoi — every point has four edge neighbours at `spacing` and four diagonal
> ones at `spacing × √2`. Perturb it appreciably and those diagonals start
> claiming edges, turning every square into a hexagon and making a grid district
> look like everything else. `LATTICE_JITTER` is deliberately tiny for this
> reason. It is not a knob worth turning up.

Block size comes from a district's `density`; position in the city modulates it
gently but never enough to override authored character. The Red Line is
canonically the most crowded district *and* sits well out from the centre — if
distance dominated, it would come out the most spacious.

## The visual model

Three decisions carry most of the hand-drawn look:

**Roads are the lightest thing on the page.** Their corridors are filled ribbons,
not strokes — and the corridors already existed, since carving parcels needs
them. Minor streets are simply the gaps between blocks, and they share the same
pale surface, so arterials read by *width and casing* rather than by colour.
Get this relationship backwards — dark lines on pale ground — and the map reads
as a pencil diagram over a document instead of as a city.

**District identity lives in the roofs, not the ground.** Colouring the ground
by district makes a political map of coloured territories. Colouring roofs
instead leaves one continuous street surface and lets the districts show through
the built fabric, which is how hand-drawn city maps actually do it. Roof colours
are the `roof:*` keys in `data/theme.json`.

**Buildings are texture, not a deep-zoom reward.** They draw from the fitted
view onward. Held back to a high zoom band, the overview is flat colour fields
with a road web on top — structurally correct and visually empty.

Line quality is baked into the geometry (`src/generate/rough.ts`), not applied
as an SVG filter. A filter re-rasterises thousands of paths on every zoom, and
it keeps wobble constant in *screen* space — so zooming in makes the ink look
straighter, when on a real drawing it should reveal more. The displacement is
indexed by position rather than vertex order, so shapes meeting along an edge
are pushed the same way and stay met.

## How the map draws

SVG, with three things making it viable at city scale:

1. Path data is built once at load and reused on every redraw.
2. Every redraw culls to the visible rectangle and the current zoom band.
3. The DOM is drawn with a margin around the viewport, and re-culled only once
   the real viewport reaches that margin. Panning inside it is free — the group
   transform has already moved the geometry. Without this, every pan frame
   rebuilds ~8,600 building paths, which measured 18 ms and dropped frames.

The **capital** carries its own label rank: uppercase, larger, letter-spaced,
drawn at every zoom, and it claims its space before anything else. A regional
capital is not a large landmark, it is a different order of thing, and sharing
type with a market town made it disappear into the list.

Labels live in screen space, not map space, so they stay legible at any zoom.
Collision avoidance is greedy: landmarks claim space first, district names take
what is left, and anything that cannot fit is dropped rather than overprinted.

## Precincts

`compounds` in `city.yaml` are planned institutional ground, and they are *not*
generated as street fabric. Villages grow; an institution is laid out. There
are three layouts:

- `hexagon` — the College of Mages. Canon is specific: six schools, a spire
  each, small rooms off every spire, one shared quad, and one spire —
  Evocation's — facing the Castle. So: six ranges round a hexagonal court, a
  spire on each corner (`spires` names them, starting at the Castle corner and
  going clockwise), turned by `angle`. A `wing` adds Evocation's hallway, run on
  out past its spire to a front range with the archway in its end, a forecourt
  beside it and the amphitheatre on the other side. Without a wing there is a
  gap in the range nearest the `gate` landmark instead.
- `keep` — the Castle. A towered curtain wall on an irregular plan, a keep, and
  lesser buildings backed against the inside of the wall.
- `quads` — quadrangles on a grid inside a wall. The Western Garrison.

Road corridors are clipped against every precinct, because you do not drive
through a college. `narrows` in `city.yaml` pinch every road inside a circle down
to a lane — the "narrow alley" of townhouses between the College and the Castle.

## The scarp and the Falls

`cliffs` in `city.yaml` are escarpments: a line along the lip and the side the
ground drops on. The lip is drawn with hachures down the face, the face goes in
with the obstacles so no street runs down it, and a landmark of kind `falls`
lays white water square across the river where it crosses.

## Generalising the fields

Field boundaries carry most of the map's visual noise at small scale, where they
are texture rather than information. So field colours **dissolve toward the
surrounding farmland as you zoom out** and resolve back into individual crops as
you come in — which is what a real map does with land cover, and the toggle is
in the HUD.

Not a blur. `feGaussianBlur` over ~2,800 polygons would rasterise the whole
layer and re-rasterise on every zoom and pan, the same trap avoided for the ink
wobble and the relief. Mixing colours costs nothing because it happens once per
bucket, and the furrow patterns fall back to flat colour while washing since a
pattern cannot be blended and is invisible at that scale anyway.

The wash is **quantised to six steps** and folded into the redraw key, so
crossing a step rebuilds and moving within one does not. A continuous value
would force a full rebuild on every wheel tick.

Measured at region zoom: 38 distinct field fills and a luminance spread of 125
becomes **7 fills and a spread of 54** — and the seven are the relief bands, not
crop types, every crop having dissolved into the wash.

## Relief shading

Ground fills are tinted by coarse elevation, giving a pseudo-3D read without
anything expensive. Deliberately **not** hillshading: there is no raster, no
DEM, no SVG lighting filter, and nothing that rasterises on zoom.

1. Twenty-odd authored control points in `region.yaml` give heights.
2. Inverse-distance weighting turns those into a smooth field — evaluating it is
   a couple of dozen multiplies.
3. A finite-difference gradient at a feature's centre gives a slope, and one dot
   product against a fixed north-west light gives a brightness.
4. That brightness is **quantised into seven bands** and stored on the feature.

The quantisation is the whole trick. Continuous shading would give every polygon
its own fill and destroy the renderer's bucketing; seven bands multiply the
bucket count by seven and change nothing else. Measured: 70 -> 107 DOM buckets,
and pan redraw unchanged. At runtime there is no lighting work at all — the
colours were computed once. The toggle costs a redraw and nothing more.

Heights are invented, but not freely: as drawn, the river runs from south to
north, so the land has to fall that way or the water runs uphill.

Light comes from the north-west because that is the cartographic convention —
the eye reads north-west lighting as raised and anything else as sunken.

## Canon labels only

The HUD carries a **Canon labels only** toggle. With it on, the map shows only
names that appear in the campaign vault — the Castle, the Red Line, the
Whitecourse, Hamlet, the signposts to Seaside and the Sharp Forest — and hides everything this project
invented: the names given to unnamed quarters, the market towns, the parishes.
The vault calls Hamlet "the only named village", so the print sheets are always
canon-only: every other town and village is drawn, and none is named. It is a label filter, not a generation
switch: the invented places are still there, still shaping the map, just
unnamed. That is the version to hand a player if you want nothing on the page
you did not write.

Features carry `canon: true` through generation; districts and landmarks take
it from the `invented:` flag in `city.yaml`, and in the country
Hamlet is the only settlement that qualifies.

## Exports

`Export SVG` and `Export PNG` render the **whole city** at one detail level,
rather than the culled on-screen view. Secret locations are generated so the
geometry stays consistent, but are never written to an export. The Anarchist's
Library will not appear on a map you hand a player.

## Print sheets

A sheet of paper cannot be zoomed, so a print is a different object from the
screen view: one fixed frame, with a title, a scale and a north point.

```bash
npm run print                 # both sheets, letter size, 300 dpi → out/plain/
npm run print -- --two-page   # 11 x 17, for two letter pages joined
```

`?print=region` and `?print=city` show the same sheets in the browser. A sheet
differs from the screen in four ways, all set in `src/render/print.ts`:

- **Labels are larger and bold**, and are judged against a boosted zoom so the
  sheet carries names the screen would hold back until you came in.
- **Districts are calmed.** Nine thousand dark roofs on pale streets is a
  texture that drowns the layout. On a sheet each district's ground is tinted
  toward its own roof colour, so a district reads as one area and the arterial
  roads are the only light lines on the page.
- **Lines are heavier** on the Squishnestashire sheet: rivers, roads and rail.
- **Names drop the article** unless it is part of the name — "Castle", "Train
  Station", but "The Red Line", "The Battered Drum". That is done in the data.

## The atlas: painted sheets

`atlas/` is a second renderer, in Python, that paints the same geometry as a
hand-drawn fantasy map: paper, washes, ink, tree and house symbols, lettering
along rivers, and a painted border. See [atlas/README.md](atlas/README.md).

```bash
npm run atlas                 # the painted sheets
npm run maps                  # the painted sheets and the plain ones
```

**To print a map, download it from the
[maps release](https://github.com/SoulAuctioneer/Questing-Time/releases/tag/maps).**
It has every sheet as a JPEG at 300 dpi, and a PDF of each set, painted and
plain.

Both commands write those full-size files to `out/maps/`, which is not
committed. They also write a small preview of each sheet to
[`Maps/`](../../Maps), at the top of the vault, which is. Git keeps every
version of a file and everyone who clones the vault downloads them all, so only
the previews go in, and only when a map is finished, not for each proof. Then
put the new full-size files in the release, over the old ones:

```bash
gh release upload maps out/maps/* --clobber --repo SoulAuctioneer/Questing-Time
```

There are three sheets: Squishnestashire, the City, and the College of Mages — the
College, the Castle and the streets between them at about 1:1000, with a key.
What that sheet letters and keys, and which of it is a guess, is in
`data/college.yaml`.

It reads `out/ir.json`, which `npm run ir` writes by running the generator
outside the browser. The generator has never depended on the DOM, so this is
the same map, drawn twice.

## Scale

Radius 1,500 m for a stated population of 50,000 — about 7,000/km², and roughly
5.8 residents per building. Both land in believable territory for a low-rise
pre-modern city.

## What this deliberately does not do yet

- **The UKaves and the sewers are not drawn.** Canon says they run under
  everything; only the cave mouth by the Castle's cliff is placed.
- **No road labels**, though roads and the traincar line carry names in the data.
- **No bridges as such.** Roads cross the river and read as bridges because of
  layer order, but nothing models a crossing.
- **Territory follows the villages.** A district is however much ground its
  nuclei cover; to resize one, move or resize its villages.
- **There is no continent sheet.** Seaside is about 320 km off and the Sharp
  Forest about 4,300 km, so each is a signpost here. The vault's Map Data now
  has the bearings, distances and latitudes a continent sheet would need.
- **Canopy crowns are one size** within a wood. They read well across the region
  but turn into flat blobs at close zoom; they want a finer second layer.
- **Woodland is unnamed.** The scattered woods are implied landscape,
  deliberately left off the label pass.
- **Roads do not detour around obstacles.** They meander, but the wander is not
  a response to terrain — a lane will cross a bog as readily as a course will,
  it just does so less straight. Real avoidance needs routing, not noise.
- **Three roofs in eight thousand still stand at the waterline**, because the
  ink wobble displaces vertices *after* the carving. Sub-pixel at any zoom.
- **Rivers run where they are told.** Relief is shading from a couple of dozen
  control points, not a surface the water is routed over.
- **Field strips ignore terrain.** They avoid water and woods but otherwise sit
  wherever a settlement puts them.
- **One theme.** `data/theme.json` is swappable but there is only the one.
- **Bitmap textures.** The paper grain is procedural (`feTurbulence`); no bitmap
  asset pipeline exists yet.
- **The countryside is flat green.** No trees, field strips, or ground texture —
  the next tier of visual work, and all of it new content rather than restyling.
- **The city edge stops abruptly.** Canon gives no walls, so the silhouette
  needs field strips and thinning fabric rather than a hard boundary. Right now
  buildings simply stop.
- **No drop shadows on buildings**, which is a large part of the reference look.
  Needs an offset copy of the building layer rather than an SVG filter, for the
  same performance reason the wobble is baked.
- **Parcel holes are kept, cell holes are not.** A ring road enclosed by a
  district carves a real hole in its parcel and that is handled; a hole falling
  entirely inside one Voronoi cell would be dropped. Not reachable at current
  road widths.

> **Stroke widths are screen pixels, and that depends on one CSS rule.**
> `src/style.css` carries `#map svg path { vector-effect: non-scaling-stroke; }`.
> `vector-effect` is *not* an inherited SVG property, so setting it on a layer
> group silently does nothing — it has to reach the shape itself. Every width in
> `theme.json` assumes that rule is present; delete it and all of them silently
> become map metres instead, which at region zoom means invisible.

> **Water is built before anything builds around it.** `generateWorld` makes the
> river and every tributary first, hands them to the City as obstacles, and
> hands them back to the region already made. This is not stylistic: when the
> region generated its own tributaries *after* the City, the City cheerfully put
> 315 houses in streams it had never been told about, and its street gaps showed
> blue wherever one crossed.

> **Nothing builds on ground already claimed.** The two fabric passes in
> `pipeline.ts` accumulate into `taken` — all village cores first, then all
> suburban skirts — so no two villages put buildings on the same spot. Order is
> the order in `city.yaml`, which reads as the order of absorption: the older
> village keeps its grain.

> **Never offset a closed concave ring in one pass.** `thicken` walks a
> centreline offsetting left and right; on an open path, or a convex closed one,
> that gives a clean band. On a concave closed ring the inner side crosses
> itself wherever the offset exceeds the local radius of curvature, and the
> clipper normalises a self-intersecting ring into a *filled disc*. The Red
> Line's ring road came out at 62.9 ha instead of 3.7 and erased the district it
> was meant to encircle. Use `thickenPath`, which splits closed loops into
> overlapping arcs short enough not to fold.

`CityResult.diag` reports what fraction of each village's ground survives
everything carved out of it. It is free to compute and it is what made the ring
road bug visible: the Red Line was keeping 5% while every other village kept
51-83%, and nothing else in the output showed it.

If building density ever outgrows SVG, the renderer is the only thing that needs
replacing — the generator emits plain geometry and knows nothing about SVG.

## Prior art

- [Azgaar's Fantasy Map Generator](https://github.com/Azgaar/Fantasy-Map-Generator) — MIT. Region scale; the layered architecture here follows its lead.
- [ProbableTrain's MapGenerator](https://github.com/ProbableTrain/MapGenerator) — GPL/LGPL. Tensor-field street generation, referenced for approach only.
- [Watabou's TownGeneratorOS](https://github.com/watabou/TownGeneratorOS) — GPL-3.0. Voronoi wards, referenced for approach only.

The two GPL projects were read for algorithms, not copied.
