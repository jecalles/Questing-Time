/**
 * SVG renderer.
 *
 * It only ever sees the geometry IR, never the spec — swapping in a WebGL
 * renderer later means reimplementing this file and nothing else.
 *
 * Two things keep SVG viable at city scale:
 *   1. Path data is built once, at load, and reused for every redraw.
 *   2. Every redraw culls to the visible rectangle and the current zoom band,
 *      so the DOM holds what is on screen rather than the whole city.
 */

import type { Feature, LayerName, MapIR, Vec2 } from '../types'
import type { Theme } from './theme'
import { bbox, centroid } from '../generate/geometry'

const SVG_NS = 'http://www.w3.org/2000/svg'

/**
 * Painter's order.
 *
 * The district fill is the street surface, so blocks and buildings stack on top
 * of it and the gaps between them *are* the minor streets. Roadways go last:
 * nothing overlaps them (the fabric was carved around them), but drawing them
 * over the top lets their casing cut a clean edge against neighbouring blocks.
 */
const LAYER_ORDER: LayerName[] = [
  // Region, from the ground up
  'farmland', 'field', 'forest', 'canopy',
  // City, sitting on it
  'boundary', 'district', 'hollow', 'clifftick', 'cliff', 'waterline', 'water', 'falls',
  'block', 'building', 'precinct', 'court', 'range', 'keep', 'wall',
  // Settlement roofs, then the road network over everything
  'settlement', 'lane', 'laneline', 'roadway', 'railbed', 'rail',
]

/**
 * Layers styled per feature rather than per layer — roofs, crops, and the road
 * hierarchy. Paths are bucketed by style key so the DOM stays small: one group
 * per distinct appearance, not one attribute per path.
 */
const PER_FEATURE_STYLE = new Set<LayerName>([
  'building', 'field', 'laneline', 'railbed', 'rail', 'farmland',
  // Open ground comes in several kinds — sunk, flooded, common, paved.
  'hollow',
  // The river is drawn heavier than a brook.
  'waterline',
  // Candy forests are not green, and the fire wizards' bowl is not a lawn.
  'forest', 'canopy', 'court',
])

/** Layers whose strokes are lines on the map rather than outlines of shapes. */
const LINE_LAYERS = new Set<LayerName>(['laneline', 'waterline', 'railbed', 'rail'])

interface Prepared {
  feature: Feature
  d: string
  min: Vec2
  max: Vec2
}

const fmt = (n: number) => (Math.round(n * 100) / 100).toString()

function toPath(points: Vec2[], closed: boolean): string {
  if (points.length < 2) return ''
  let d = `M${fmt(points[0][0])} ${fmt(points[0][1])}`
  for (let i = 1; i < points.length; i++) d += `L${fmt(points[i][0])} ${fmt(points[i][1])}`
  return closed ? d + 'Z' : d
}

export class MapView {
  readonly svg: SVGSVGElement
  private viewport: SVGGElement
  private overlay: SVGGElement
  private layers = new Map<LayerName, SVGGElement>()
  private prepared = new Map<LayerName, Prepared[]>()
  private ir: MapIR | null = null
  private transform = { k: 1, x: 0, y: 0 }
  private baseScale = 1
  private frame = 0
  /** The rect the current DOM was culled for, and how many LOD thresholds were
   *  active at the time. Panning inside that rect needs no rebuild at all. */
  private renderedFor: { min: Vec2; max: Vec2; bands: number } | null = null
  private thresholds: number[] = []
  /** When true, only names from the original source documents are labelled. */
  private canonOnly = false
  /** When true, ground fills are tinted by their baked relief band. */
  private relief = true
  /** When true, field colours dissolve toward one wash as you zoom out. */
  private generalise = true
  /**
   * Print settings. A sheet of paper is read closer than a screen and cannot be
   * zoomed, so a print wants labels the screen would hold back until you came
   * in, and a field quilt the screen would have dissolved.
   */
  private labelBoost = 1
  private washCap = 1
  private furniture = ''
  /** The City's own sheet carries its name in the title block, not on the map. */
  private hideCapital = false
  /** Type size multiplier. Paper is read at arm's length, not at a monitor's. */
  private labelScale = 1
  /** Weight for every label. */
  private labelWeight = 400
  /** Multiplier for roads, rivers and rail drawn as lines. */
  private lineScale = 1
  /**
   * How far a district's ground takes on the colour of its roofs, 0..1.
   *
   * At 0 the street surface is one pale cream everywhere and every roof stands
   * against it, which is right up close and far too busy on a whole-city sheet:
   * nine thousand dark shapes on a light ground is a texture, and it drowns
   * both the layout and the labels. Tinting the ground toward the roofs turns
   * each district into one calm area of colour with the buildings as a grain
   * within it, and leaves the arterials as the only light lines on the page.
   */
  private calm = 0
  private tintCache = new Map<string, string>()
  private mixCache = new Map<string, string>()

  constructor(private host: HTMLElement, private theme: Theme) {
    this.svg = document.createElementNS(SVG_NS, 'svg')
    this.svg.setAttribute('width', '100%')
    this.svg.setAttribute('height', '100%')
    this.svg.style.background = theme.background
    this.svg.append(this.buildDefs())

    this.viewport = document.createElementNS(SVG_NS, 'g')
    this.overlay = document.createElementNS(SVG_NS, 'g')
    this.overlay.setAttribute('pointer-events', 'none')

    for (const layer of LAYER_ORDER) {
      const g = document.createElementNS(SVG_NS, 'g')
      g.dataset.layer = layer
      this.applyStyle(g, layer)
      this.layers.set(layer, g)
      this.viewport.append(g)
    }
    this.svg.append(this.viewport)
    if (theme.grain) {
      const blotch = document.createElementNS(SVG_NS, 'rect')
      blotch.setAttribute('width', '100%')
      blotch.setAttribute('height', '100%')
      blotch.setAttribute('filter', 'url(#blotch)')
      blotch.setAttribute('pointer-events', 'none')
      const paper = document.createElementNS(SVG_NS, 'rect')
      paper.setAttribute('width', '100%')
      paper.setAttribute('height', '100%')
      paper.setAttribute('filter', 'url(#grain)')
      paper.setAttribute('pointer-events', 'none')
      const vignette = document.createElementNS(SVG_NS, 'rect')
      vignette.setAttribute('width', '100%')
      vignette.setAttribute('height', '100%')
      vignette.setAttribute('fill', 'url(#vignette)')
      vignette.setAttribute('pointer-events', 'none')
      this.svg.append(blotch, paper, vignette)
    }
    this.svg.append(this.overlay)
    host.append(this.svg)
  }

  private buildDefs(): SVGDefsElement {
    const defs = document.createElementNS(SVG_NS, 'defs')
    const parts: string[] = []

    if (this.theme.grain) {
      // Procedural paper grain and a coarser blotch — texture without shipping
      // a single bitmap.
      parts.push(`
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" seed="7" result="n"/>
          <feColorMatrix in="n" type="saturate" values="0"/>
          <feComponentTransfer><feFuncA type="linear" slope="0.09"/></feComponentTransfer>
        </filter>
        <filter id="blotch" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0035" numOctaves="5" seed="19" result="n"/>
          <feColorMatrix in="n" type="saturate" values="0"/>
          <feComponentTransfer><feFuncA type="linear" slope="0.15"/></feComponentTransfer>
        </filter>
        <!-- A page has edges. Darkening them settles the map onto paper and
             stops the ground reading as an infinite flat plane. -->
        <radialGradient id="vignette" cx="50%" cy="50%" r="72%">
          <stop offset="55%" stop-color="#2b2416" stop-opacity="0"/>
          <stop offset="100%" stop-color="#2b2416" stop-opacity="0.26"/>
        </radialGradient>`)
    }

    // Furrow patterns. Defined in user space so they scale with the map — a
    // ploughed field's rows are on the ground, not on the screen.
    for (const [key, style] of Object.entries(this.theme.styles)) {
      if (!style.stripe) continue
      const { colour, spacing, angle, width = 1.6 } = style.stripe
      parts.push(`
        <pattern id="${patternId(key)}" patternUnits="userSpaceOnUse"
                 width="${spacing}" height="${spacing}"
                 patternTransform="rotate(${angle})">
          <rect width="${spacing}" height="${spacing}" fill="${style.fill ?? 'none'}"/>
          <line x1="0" y1="0" x2="0" y2="${spacing}" stroke="${colour}" stroke-width="${width}"/>
        </pattern>`)
    }

    defs.innerHTML = parts.join('')
    return defs
  }

  /** A style's paint: a furrow pattern where one is defined, else a flat fill. */
  private fillFor(key: string): string {
    const style = this.theme.styles[key]
    if (!style) return 'none'
    return style.stripe ? `url(#${patternId(key)})` : style.fill ?? 'none'
  }

  /** Layer-level styling; individual paths stay attribute-free and cheap. */
  private applyStyle(g: SVGGElement, layer: LayerName) {
    const s = this.theme.styles[layer]
    if (!s) return
    if (s.fill) g.setAttribute('fill', s.fill)
    if (s.stroke) g.setAttribute('stroke', s.stroke)
    const k = LINE_LAYERS.has(layer) ? this.lineScale : 1
    if (s.width !== undefined) g.setAttribute('stroke-width', String(s.width * k))
    if (s.dash) g.setAttribute('stroke-dasharray', scaleDash(s.dash, k))
    if (!s.fill) g.setAttribute('fill', 'none')
    g.setAttribute('stroke-linejoin', 'round')
    g.setAttribute('stroke-linecap', 'round')
  }

  setMap(ir: MapIR) {
    this.ir = ir
    this.prepared.clear()
    for (const layer of LAYER_ORDER) this.prepared.set(layer, [])

    for (const f of ir.features) {
      if (f.kind === 'point') continue // landmarks live in the screen-space overlay
      const bucket = this.prepared.get(f.layer)
      if (!bucket) continue
      const bb = bbox(f.points)
      bucket.push({ feature: f, d: toPath(f.points, f.kind === 'polygon'), min: bb.min, max: bb.max })
    }
    // Distinct LOD thresholds; crossing one changes what should be drawn.
    this.thresholds = [...new Set(
      ir.features.map((f) => f.minZoom).filter((z): z is number => !!z),
    )].sort((a, b) => a - b)
    this.renderedFor = null
    this.redraw()
  }

  setTransform(t: { k: number; x: number; y: number }, baseScale: number) {
    this.transform = t
    this.baseScale = baseScale
    this.viewport.setAttribute('transform', `translate(${t.x},${t.y}) scale(${t.k})`)
    // Coalesce redraws to one per animation frame while panning.
    if (this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      this.redraw()
    })
  }

  /**
   * How far field colours have dissolved toward a single wash, 0..1.
   *
   * Cartographic generalisation: a map shows individual parcels up close and
   * one flat land-cover tone from far off, because at small scale the parcel
   * boundaries are noise rather than information. Doing this with a blur would
   * mean rasterising the whole field layer on every zoom and pan; mixing the
   * colours costs nothing, because it happens once per bucket.
   *
   * Quantised to six steps so it can join the redraw key — a continuous value
   * would force a full rebuild on every wheel tick.
   */
  private washAt(rel: number): number {
    if (!this.generalise) return 0
    const t = Math.max(0, Math.min(this.washCap, (1.5 - rel) / (1.5 - 0.15)))
    return Math.round(t * 5) / 5
  }

  /** Blend two hex colours. */
  private mix(from: string, to: string, amount: number): string {
    if (amount <= 0 || !from.startsWith('#') || !to.startsWith('#')) return from
    const key = `${from}|${to}|${amount}`
    const hit = this.mixCache.get(key)
    if (hit) return hit
    const ch = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16)
    const out =
      '#' +
      [0, 1, 2]
        .map((i) =>
          Math.round(ch(from, i) + (ch(to, i) - ch(from, i)) * amount)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    this.mixCache.set(key, out)
    return out
  }

  /** Dissolve field colours toward the surrounding farmland, or restore them. */
  setGeneralise(on: boolean) {
    this.generalise = on
    this.renderedFor = null
    this.redraw()
  }

  /** Turn the pseudo-relief shading on or off. Costs a redraw, nothing more —
   *  the bands were computed at generation. */
  setRelief(on: boolean) {
    this.relief = on
    this.renderedFor = null
    this.redraw()
  }

  /**
   * A fill, brightened or darkened by its relief band.
   *
   * Cached per (colour, band): there are a couple of dozen fills and seven
   * bands, so this runs a few hundred times ever and never again.
   */
  private tint(colour: string, band: number): string {
    if (!this.relief || !band || !colour.startsWith('#') || colour.length < 7) return colour
    const key = `${colour}|${band}`
    const hit = this.tintCache.get(key)
    if (hit) return hit
    const f = 1 + band * 0.055
    const ch = (i: number) => {
      const v = parseInt(colour.slice(1 + i * 2, 3 + i * 2), 16)
      return Math.max(0, Math.min(255, Math.round(v * f)))
        .toString(16)
        .padStart(2, '0')
    }
    const out = `#${ch(0)}${ch(1)}${ch(2)}`
    this.tintCache.set(key, out)
    return out
  }

  /** Configure for a fixed sheet rather than a screen. See `labelBoost`. */
  setPrint(opts: {
    labelBoost?: number; washCap?: number; furniture?: string; hideCapital?: boolean
    labelScale?: number; labelWeight?: number; lineScale?: number; calm?: number
  }) {
    this.hideCapital = !!opts.hideCapital
    this.labelScale = opts.labelScale ?? 1
    this.labelWeight = opts.labelWeight ?? 400
    this.lineScale = opts.lineScale ?? 1
    this.calm = opts.calm ?? 0
    for (const [layer, g] of this.layers) this.applyStyle(g, layer)
    this.labelBoost = opts.labelBoost ?? 1
    this.washCap = opts.washCap ?? 1
    this.furniture = opts.furniture ?? ''
    this.renderedFor = null
    this.redraw()
  }

  /** Filter labels down to source-canon names, or restore everything. */
  setCanonOnly(on: boolean) {
    this.canonOnly = on
    this.drawOverlay(this.relativeZoom)
  }

  get currentTransform(): { k: number; x: number; y: number } {
    return this.transform
  }

  /** Zoom relative to the initial fit-to-screen view, which is what LOD bands
   *  are expressed in. */
  get relativeZoom(): number {
    return this.transform.k / this.baseScale
  }

  private visibleRect(margin: number): { min: Vec2; max: Vec2 } {
    const { width, height } = this.host.getBoundingClientRect()
    const { k, x, y } = this.transform
    const w = width / k
    const h = height / k
    return {
      min: [-x / k - w * margin, -y / k - h * margin],
      max: [-x / k + w * (1 + margin), -y / k + h * (1 + margin)],
    }
  }

  private redraw() {
    if (!this.ir) return
    const rel = this.relativeZoom
    // Drawn with a margin; re-culled only once the real viewport reaches it.
    const view = this.visibleRect(0.35)
    const tight = this.visibleRect(0)
    const wash = this.washAt(rel)
    // Fold the wash step into the band key: crossing a step must rebuild, but
    // moving within one must not.
    const bands = this.thresholds.filter((t) => rel >= t).length + wash * 100

    const covered =
      this.renderedFor !== null &&
      this.renderedFor.bands === bands &&
      tight.min[0] >= this.renderedFor.min[0] &&
      tight.min[1] >= this.renderedFor.min[1] &&
      tight.max[0] <= this.renderedFor.max[0] &&
      tight.max[1] <= this.renderedFor.max[1]

    // The group transform has already moved the geometry; only the screen-space
    // labels need repositioning.
    if (covered) {
      this.drawOverlay(rel)
      return
    }
    this.renderedFor = { min: view.min, max: view.max, bands }

    for (const layer of LAYER_ORDER) {
      const items = this.prepared.get(layer) ?? []
      const perFeature = PER_FEATURE_STYLE.has(layer)
      // Roofs are grouped by colour rather than carrying a fill attribute each;
      // with thousands of buildings on screen that is a lot of DOM to avoid.
      const buckets = new Map<string, string[]>()
      const parts: string[] = []
      for (const p of items) {
        const f = p.feature
        if (f.secret) continue
        if (f.minZoom !== undefined && rel < f.minZoom) continue
        if (f.maxZoom !== undefined && rel > f.maxZoom) continue
        if (p.max[0] < view.min[0] || p.min[0] > view.max[0]) continue
        if (p.max[1] < view.min[1] || p.min[1] > view.max[1]) continue
        const band = this.relief ? f.shade ?? 0 : 0
        // A calmed layer is coloured per district, so it buckets per district.
        const calmed = this.calm > 0 && CALM_LAYERS.has(layer) && f.district
        if (perFeature || band || calmed) {
          const key = `${f.style}|${band}|${calmed ? f.district : ''}`
          const bucket = buckets.get(key)
          if (bucket) bucket.push(`<path d="${p.d}"/>`)
          else buckets.set(key, [`<path d="${p.d}"/>`])
        } else {
          parts.push(`<path d="${p.d}"/>`)
        }
      }
      // Fields dissolve toward the farmland they sit in. Their boundaries carry
      // most of the visual noise at small scale, so the stroke goes with them.
      const target = this.theme.styles.farmland?.fill ?? '#9db268'
      const grouped = [...buckets]
        .map(([key, paths]) => {
          const [styleKey, bandStr, district] = key.split('|')
          const band = Number(bandStr) || 0
          const st = this.theme.styles[styleKey] ?? this.theme.styles[layer]
          const washing = layer === 'field' && wash > 0
          // A furrow pattern cannot be blended, and is invisible at this scale
          // anyway — fall back to the flat colour before mixing.
          let base = washing ? st?.fill ?? 'none' : this.fillFor(styleKey)
          if (base === 'none' && layer !== 'laneline' && !LINE_LAYERS.has(layer)) {
            base = this.theme.styles[layer]?.fill ?? 'none'
          }
          let stroke = st?.stroke
          // Calm: pull this district's ground toward the colour of its roofs,
          // and take the hard dark outline off the roofs themselves.
          const roof = district ? this.theme.styles[`roof:${district}`]?.fill : undefined
          if (roof && this.calm > 0) {
            if (layer === 'district') base = this.mix(base, roof, this.calm * 0.62)
            else if (layer === 'block') {
              base = this.mix(base, roof, this.calm * 0.8)
              stroke = undefined
            } else if (layer === 'building') {
              stroke = this.mix(roof, '#1f170d', 0.3)
            }
          }
          const fill = this.tint(washing ? this.mix(base, target, wash) : base, band)
          const attrs = [`fill="${fill}"`]
          if (stroke && stroke !== 'none') {
            attrs.push(`stroke="${washing ? this.mix(stroke, fill, wash) : this.tint(stroke, band)}"`)
          } else if (roof && this.calm > 0 && layer === 'block') {
            attrs.push('stroke="none"')
          }
          const k = LINE_LAYERS.has(layer) ? this.lineScale : 1
          if (st?.width !== undefined) attrs.push(`stroke-width="${st.width * k}"`)
          if (st?.dash && k !== 1) attrs.push(`stroke-dasharray="${scaleDash(st.dash, k)}"`)
          return `<g ${attrs.join(' ')}>${paths.join('')}</g>`
        })
        .join('')
      this.layers.get(layer)!.innerHTML = grouped + parts.join('')
    }
    this.drawOverlay(rel)
  }

  /** Markers and labels live in screen space so they stay legible at any zoom. */
  private drawOverlay(rel: number) {
    if (!this.ir) return
    const { k, x, y } = this.transform
    const project = (p: Vec2): Vec2 => [p[0] * k + x, p[1] * k + y]
    const { width, height } = this.host.getBoundingClientRect()
    const L = this.theme.labels

    // Greedy collision avoidance. A label that cannot find clear space is
    // dropped rather than drawn over its neighbour.
    const claimed: { x0: number; y0: number; x1: number; y1: number }[] = []
    const LS = this.labelScale
    const weight = this.labelWeight
    const claim = (cx: number, cy: number, text: string, size: number): boolean => {
      const w = text.length * size * (weight > 500 ? 0.56 : 0.52)
      const box = { x0: cx - w / 2, y0: cy - size * 1.08, x1: cx + w / 2, y1: cy + size * 0.42 }
      for (const c of claimed) {
        if (box.x0 < c.x1 && box.x1 > c.x0 && box.y0 < c.y1 && box.y1 > c.y0) return false
      }
      claimed.push(box)
      return true
    }
    const onScreen = (px: number, py: number, pad: number) =>
      px >= -pad && py >= -40 && px <= width + pad && py <= height + 40

    // Labels are judged against a boosted zoom in print: see `labelBoost`.
    const lrel = rel * this.labelBoost

    // Towns and villages. Every one gets a mark whether or not it has a name —
    // the vault names two places in all of Squishnestashire, and the rest still exist.
    const placeParts: string[] = []
    for (const f of this.ir.features) {
      if (f.layer !== 'place') continue
      if (f.minZoom !== undefined && rel < f.minZoom) continue
      if (f.maxZoom !== undefined && rel > f.maxZoom) continue
      const [px, py] = project(f.points[0])
      if (!onScreen(px, py, 20)) continue
      const st = this.theme.styles[f.style]
      const r = f.style === 'town' ? 3.6 : 2.1
      placeParts.push(
        `<circle cx="${fmt(px)}" cy="${fmt(py)}" r="${r}" fill="${st?.fill ?? '#333'}"` +
          ` stroke="${st?.stroke ?? '#fff'}" stroke-width="${st?.width ?? 1}"/>`,
      )
    }

    // Depots and halts, under the landmark labels.
    const railParts: string[] = []
    for (const f of this.ir.features) {
      if (f.layer !== 'railstop' || f.secret) continue
      if (f.minZoom !== undefined && rel < f.minZoom) continue
      if (f.maxZoom !== undefined && rel > f.maxZoom) continue
      const [px, py] = project(f.points[0])
      if (!onScreen(px, py, 60)) continue
      const st = this.theme.styles[f.style] ?? this.theme.styles.railstop
      const r = f.style === 'halt' ? 2.4 : 4
      railParts.push(
        `<rect x="${fmt(px - r)}" y="${fmt(py - r)}" width="${fmt(r * 2)}" height="${fmt(r * 2)}"` +
          ` fill="${st?.fill ?? '#333'}" stroke="${st?.stroke ?? '#fff'}"` +
          ` stroke-width="${st?.width ?? 1}"/>`,
      )
    }

    // Ordered by rank: the capital first, so it never loses its space to a
    // market town that happened to be earlier in the feature list, then area
    // and water names, then everything else.
    const landmarkParts: string[] = []
    const st = this.theme.styles.landmark
    const order = (f: Feature) =>
      f.rank === 'capital' ? 0 : f.rank === 'town' ? 1 : f.rank === 'area' ? 2 : f.rank === 'water' ? 4 : 3
    const landmarks = this.ir.features
      .filter((f) => f.layer === 'landmark' && !f.secret)
      .sort((a, b) => order(a) - order(b) || (a.minZoom ?? 0) - (b.minZoom ?? 0))

    for (const f of landmarks) {
      if (this.canonOnly && !f.canon) continue
      if (this.hideCapital && f.rank === 'capital') continue
      if (f.minZoom !== undefined && lrel < f.minZoom) continue
      if (f.maxZoom !== undefined && rel > f.maxZoom) continue
      const [px, py] = project(f.points[0])
      if (!onScreen(px, py, 160)) continue

      // Area and water names mark no point, so they get no dot.
      if (f.rank === 'area' || f.rank === 'water') {
        const water = f.rank === 'water'
        const size = (water ? 12.5 : 17) * LS
        const text = water ? f.name ?? '' : (f.name ?? '').toUpperCase()
        let angle = 0
        if (f.along && f.along.length > 1) {
          const [ax, ay] = project(f.along[0])
          const [bx, by] = project(f.along[f.along.length - 1])
          angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI
          // Keep it the right way up.
          if (angle > 90) angle -= 180
          if (angle < -90) angle += 180
        }
        // Rotated text claims a square, which is crude but errs toward space.
        const reach = angle ? text.length * size * 0.3 : 0
        if (!claim(px, py - reach * 0.3, text, size * (water ? 1 : 1.4))) continue
        landmarkParts.push(
          `<text x="${fmt(px)}" y="${fmt(py)}" text-anchor="middle" font-family="${L.family}"` +
            ` font-size="${fmt(size)}" font-style="italic" font-weight="${weight}"` +
            ` letter-spacing="${water ? 1.2 : 5}"` +
            (angle ? ` transform="rotate(${fmt(angle)} ${fmt(px)} ${fmt(py)})" dy="${fmt(-6 * LS)}"` : '') +
            ` fill="${water ? L.waterColour ?? L.colour : L.areaColour ?? L.colour}"` +
            ` paint-order="stroke" stroke="${L.halo}" stroke-width="${fmt((water ? 3.5 : 5) * LS)}"` +
            ` stroke-linejoin="round">${escape(text)}</text>`,
        )
        continue
      }

      const capital = f.rank === 'capital'
      const town = f.rank === 'town'
      const size = (capital ? 19 : town ? 15 : 12.5) * LS
      // A lake is its own mark, and a signpost marks no point: it points.
      const undotted = capital || f.kindHint === 'lake' || f.kindHint === 'signpost'
      const name = f.kindHint === 'signpost' && f.along ? withArrow(f.name ?? '', f.along) : f.name ?? ''
      const text = capital ? name.toUpperCase() : name
      // Above the mark if there is room; failing that below, then either side.
      // Only when all four are taken is the name dropped.
      const half = text.length * size * 0.26
      const spots: { x: number; y: number; anchor: string }[] = capital
        ? [{ x: px, y: py - 4, anchor: 'middle' }]
        : [
            { x: px, y: py - 10 * LS, anchor: 'middle' },
            { x: px, y: py + size + 7 * LS, anchor: 'middle' },
            { x: px + 9 * LS, y: py + size * 0.34, anchor: 'start' },
            { x: px - 9 * LS, y: py + size * 0.34, anchor: 'end' },
          ]
      // Under the water, not across it.
      if (f.kindHint === 'lake') spots.unshift({ x: px, y: py + size * 2.1, anchor: 'middle' })
      const spot = spots.find((sp) =>
        claim(
          sp.anchor === 'start' ? sp.x + half : sp.anchor === 'end' ? sp.x - half : sp.x,
          sp.y, text, size * (capital ? 1.25 : 1),
        ),
      )

      // The marker dot always draws; only the text needs clear space. A capital
      // needs no dot — the name is the mark.
      if (!undotted) {
        landmarkParts.push(
          `<circle cx="${fmt(px)}" cy="${fmt(py)}" r="${fmt((town ? 5 : 4) * Math.sqrt(LS))}" fill="${st.fill}"` +
            ` stroke="${st.stroke}" stroke-width="${st.width}"/>`,
        )
      }
      if (spot) {
        landmarkParts.push(
          `<text x="${fmt(spot.x)}" y="${fmt(spot.y)}" text-anchor="${spot.anchor}"` +
            ` font-family="${L.family}" font-size="${fmt(size)}"` +
            ` font-weight="${Math.max(weight, capital || town ? 600 : 400)}"` +
            (capital ? ' letter-spacing="3.4"' : '') +
            ` fill="${L.colour}" paint-order="stroke" stroke="${L.halo}"` +
            ` stroke-width="${fmt((capital ? 6 : 4) * LS)}" stroke-linejoin="round">${escape(text)}</text>`,
        )
      }
    }

    // District names, while the whole city is still readable at a glance.
    const districtParts: string[] = []
    if (rel < 6) {
      const opacity = rel > 4 ? (6 - rel) / 2 : 1
      for (const f of this.ir.features) {
        if (f.layer !== 'district' || f.secret || !f.name) continue
        if (this.canonOnly && !f.canon) continue
        if (f.minZoom !== undefined && rel < f.minZoom) continue
        const [px, cy] = project(centroid(f.points))
        if (!onScreen(px, cy, 100)) continue
        // A district name can sit anywhere in its district. Try the middle,
        // then step away from whatever landmark got there first.
        const text = f.name.toUpperCase()
        const dsize = 13 * LS
        const py = [0, -24, 24, -48, 48, -72, 72]
          .map((dy) => cy + dy * LS)
          .find((y) => claim(px, y, text, dsize * 1.25))
        if (py === undefined) continue
        districtParts.push(
          `<text x="${fmt(px)}" y="${fmt(py)}" text-anchor="middle" font-family="${L.family}"` +
            ` font-size="${fmt(dsize)}" font-weight="${weight}" letter-spacing="${fmt(2.4 * LS)}"` +
            ` fill="${L.districtColour}" opacity="${fmt(opacity)}"` +
            ` paint-order="stroke" stroke="${L.halo}" stroke-width="${fmt(4.5 * LS)}"` +
            ` stroke-linejoin="round">${escape(f.name.toUpperCase())}</text>`,
        )
      }
    }

    this.overlay.innerHTML =
      districtParts.join('') + placeParts.join('') + railParts.join('') +
      landmarkParts.join('') + this.furniture
  }
}

const patternId = (key: string) => `pat-${key.replace(/[^a-z0-9]/gi, '-')}`

/** Layers that take a district's colour when the map is calmed. */
const CALM_LAYERS = new Set<LayerName>(['district', 'block', 'building'])

/** Scale a dash pattern with its stroke, so a heavier line keeps its rhythm. */
const scaleDash = (dash: string, k: number) =>
  k === 1 ? dash : dash.split(/[\s,]+/).map((n) => fmt(Number(n) * k)).join(' ')

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&apos;')

/** A signpost's name with the nearest of eight arrows, on the side it points to. */
function withArrow(name: string, along: Vec2[]): string {
  const dx = along[1][0] - along[0][0]
  const dy = along[1][1] - along[0][1]
  const eighth = (Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8
  // U+FE0E keeps the diagonal arrows as type, not emoji.
  const arrow = '↑↗→↘↓↙←↖'[eighth] + '\uFE0E'
  return dx < 0 ? `${arrow} ${name}` : `${name} ${arrow}`
}
