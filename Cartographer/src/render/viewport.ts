/** Infinite pan and zoom, courtesy of d3-zoom. */

import { select, type Selection } from 'd3-selection'
import 'd3-transition' // registers selection.transition, used by reset()
import { zoom as d3zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom'
import type { Vec2 } from '../types'
import type { MapView } from './svg'

export interface Viewport {
  baseScale: number
  reset(): void
  destroy(): void
  onZoom: ((t: ZoomTransform, rel: number) => void) | null
}

/** Below this, a measurement is a lie — the host is detached or unlaid-out. */
const MIN_CREDIBLE_PX = 50
const MAX_FIT_ATTEMPTS = 60

export function attachViewport(
  view: MapView,
  host: HTMLElement,
  bounds: { min: Vec2; max: Vec2 },
  padding = 60,
  /** Full world extent, so zooming out can reach the far edge of the region. */
  worldBounds?: { min: Vec2; max: Vec2 },
): Viewport {
  const api: Viewport = { baseScale: 1, reset: () => {}, destroy: () => {}, onZoom: null }

  let behaviour: ZoomBehavior<SVGSVGElement, unknown> | null = null
  let selection: Selection<SVGSVGElement, unknown, null, undefined> | null = null
  let observer: ResizeObserver | null = null

  const fit = (width: number, height: number) => {
    const w = Math.max(1, bounds.max[0] - bounds.min[0])
    const h = Math.max(1, bounds.max[1] - bounds.min[1])
    const fitted = Math.min((width - padding * 2) / w, (height - padding * 2) / h)
    const baseScale = Number.isFinite(fitted) && fitted > 0 ? fitted : 1
    api.baseScale = baseScale

    const initial = zoomIdentity
      .translate(
        width / 2 - ((bounds.min[0] + bounds.max[0]) / 2) * baseScale,
        height / 2 - ((bounds.min[1] + bounds.max[1]) / 2) * baseScale,
      )
      .scale(baseScale)

    // Far enough out to hold all of Squishnestashire, with a little room to spare.
    const worldSpan = worldBounds
      ? Math.max(worldBounds.max[0] - worldBounds.min[0], worldBounds.max[1] - worldBounds.min[1])
      : Math.max(w, h)
    const minScale = Math.min(0.5, (Math.max(w, h) / worldSpan) * 0.8)

    behaviour = d3zoom<SVGSVGElement, unknown>()
      // Out to the signposts, in to a doorstep.
      .scaleExtent([baseScale * minScale, baseScale * 500])
      .on('zoom', (event: { transform: ZoomTransform }) => {
        const t = event.transform
        view.setTransform({ k: t.k, x: t.x, y: t.y }, baseScale)
        api.onZoom?.(t, t.k / baseScale)
      })

    selection = select(view.svg)
    selection.call(behaviour).call(behaviour.transform, initial)
    selection.on('dblclick.zoom', null)

    api.reset = () => {
      if (selection && behaviour) selection.transition().duration(600).call(behaviour.transform, initial)
    }

    // Culling reads the host size on each redraw, so a resize only needs a nudge.
    observer = new ResizeObserver(() => view.setTransform(view.currentTransform, api.baseScale))
    observer.observe(host)
  }

  /**
   * Fitting depends on the host having a real size, which is not guaranteed at
   * construction — during an HMR swap the element can measure 0x0 for a frame.
   * Fitting to that mirrors the map off-screen, so wait for a credible reading.
   */
  const tryFit = (attempt = 0) => {
    if (observer) return // already fitted
    const r = host.getBoundingClientRect()
    if ((r.width < MIN_CREDIBLE_PX || r.height < MIN_CREDIBLE_PX) && attempt < MAX_FIT_ATTEMPTS) {
      requestAnimationFrame(() => tryFit(attempt + 1))
      return
    }
    fit(
      r.width >= MIN_CREDIBLE_PX ? r.width : window.innerWidth || 1280,
      r.height >= MIN_CREDIBLE_PX ? r.height : window.innerHeight || 720,
    )
  }
  tryFit()

  api.destroy = () => {
    observer?.disconnect()
    observer = null
    if (selection && behaviour) selection.on('.zoom', null)
  }
  return api
}
