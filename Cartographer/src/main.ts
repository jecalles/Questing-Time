/**
 * Wiring. Load canon, generate, render, and hand the result to the viewport.
 *
 * Vite's HMR gives the live-edit loop for free: touching data/city.yaml
 * invalidates the raw import, which reloads this module and regenerates the
 * city. Because generation is seeded, the map you get back is the same map plus
 * your edit — not a fresh roll of the dice.
 */

import cityYaml from '../data/city.yaml?raw'
import regionYaml from '../data/region.yaml?raw'
import themeJson from '../data/theme.json'
import { parseCity, parseRegion, SpecError } from './data/load'
import { generateWorld } from './generate/world'
import { LOD } from './generate/pipeline'
import { MapView } from './render/svg'
import { attachViewport } from './render/viewport'
import { download, exportSvg, svgToPng } from './render/export'
import { furniture, sheetFor } from './render/print'
import type { Theme } from './render/theme'

const host = document.getElementById('map')!
const theme = themeJson as Theme

/** HMR re-runs this module; tear the previous view down so observers and zoom
 *  handlers do not accumulate across reloads. */
let teardown: (() => void) | null = null

function showError(message: string) {
  document.getElementById('error')?.remove()
  const el = document.createElement('div')
  el.id = 'error'
  el.textContent = message
  document.body.append(el)
}

function boot() {
  teardown?.()
  document.getElementById('error')?.remove()
  host.innerHTML = ''

  const started = performance.now()
  const ir = generateWorld(parseRegion(regionYaml), parseCity(cityYaml))
  const elapsed = Math.round(performance.now() - started)

  const view = new MapView(host, theme)
  view.setMap(ir)

  // `?print=region` or `?print=city` (add `&size=tabloid` for 11 x 17): one fixed
  // sheet, no controls. The frame
  // fills whatever size the window is, so the capture script only has to open
  // a window of the right shape.
  const params = new URLSearchParams(location.search)
  const sheet = sheetFor(params.get('print') ?? '', ir, params.get('size') === 'tabloid' ? 'tabloid' : 'letter')
  if (sheet) {
    document.body.classList.add('print')
    const { width, height } = host.getBoundingClientRect()
    const k = width / (sheet.frame.max[0] - sheet.frame.min[0])
    // LOD bands are relative to the fitted *city* view, whatever is on the sheet.
    const base = Math.min(
      (width - 120) / (ir.bounds.max[0] - ir.bounds.min[0]),
      (height - 120) / (ir.bounds.max[1] - ir.bounds.min[1]),
    )
    view.setCanonOnly(params.get('canon') !== '0')
    view.setPrint({
      labelBoost: sheet.labelBoost,
      washCap: sheet.washCap,
      labelScale: sheet.labelScale,
      labelWeight: sheet.labelWeight,
      lineScale: sheet.lineScale,
      calm: sheet.calm,
      hideCapital: sheet.id === 'city',
      furniture: params.get('bare') === '1' ? '' : furniture(sheet, width, height, theme),
    })
    view.setTransform({ k, x: -sheet.frame.min[0] * k, y: -sheet.frame.min[1] * k }, base)
    // Two frames: one for the coalesced redraw, one for it to reach the screen.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        ;(window as unknown as { __sheetReady?: boolean }).__sheetReady = true
      }),
    )
    return
  }

  const viewport = attachViewport(view, host, ir.bounds, 60, ir.worldBounds)
  teardown = () => viewport.destroy()

  document.getElementById('hud-title')!.textContent = ir.name
  document.getElementById('hud-stats')!.textContent =
    `${ir.stats.districts} districts · ${ir.stats.blocks.toLocaleString()} blocks · ` +
    `${ir.stats.buildings.toLocaleString()} buildings · ${ir.stats.settlements} settlements · ` +
    `${ir.stats.fields.toLocaleString()} fields · ${elapsed}ms`

  const scaleEl = document.getElementById('hud-scale')!
  const hintEl = document.getElementById('hud-hover')!
  const updateScale = (rel: number) => {
    scaleEl.textContent = `zoom ${rel.toFixed(1)}×`
    hintEl.textContent =
      rel < 0.25 ? 'Squishnestashire · zoom in for the City'
      : rel < LOD.buildings ? 'zoom in for buildings'
      : rel < 6 ? 'drag to pan · scroll to zoom'
      : 'doorstep detail'
  }
  updateScale(1)
  viewport.onZoom = (_t, rel) => updateScale(rel)

  ;(document.getElementById('reset-view') as HTMLButtonElement).onclick = () => viewport.reset()

  const canonBox = document.getElementById('canon-only') as HTMLInputElement
  view.setCanonOnly(canonBox.checked)
  canonBox.onchange = () => view.setCanonOnly(canonBox.checked)

  const reliefBox = document.getElementById('relief-on') as HTMLInputElement
  view.setRelief(reliefBox.checked)
  reliefBox.onchange = () => view.setRelief(reliefBox.checked)

  const generaliseBox = document.getElementById('generalise-on') as HTMLInputElement
  view.setGeneralise(generaliseBox.checked)
  generaliseBox.onchange = () => view.setGeneralise(generaliseBox.checked)

  const svgBtn = document.getElementById('export-svg') as HTMLButtonElement
  const pngBtn = document.getElementById('export-png') as HTMLButtonElement
  const slug = ir.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

  // Zoomed out, the subject is Squishnestashire; zoomed in, it is the City.
  const detailNow = () => Math.max(0.05, Math.min(6, view.relativeZoom))
  const nameNow = () => (view.relativeZoom < 0.35 ? `${slug}-shire` : slug)

  svgBtn.onclick = () => {
    download(
      `${nameNow()}.svg`,
      new Blob([exportSvg(ir, theme, detailNow())], { type: 'image/svg+xml' }),
    )
  }
  pngBtn.onclick = async () => {
    pngBtn.disabled = true
    pngBtn.textContent = 'Rendering…'
    try {
      download(`${nameNow()}.png`, await svgToPng(exportSvg(ir, theme, detailNow()), 2))
    } catch (e) {
      showError(`PNG export failed: ${(e as Error).message}`)
    } finally {
      pngBtn.disabled = false
      pngBtn.textContent = 'Export PNG'
    }
  }
}

try {
  boot()
} catch (e) {
  showError(
    e instanceof SpecError
      ? `Problem in the map data\n\n  ${e.message}\n\nFix the file and the map will rebuild on save.`
      : `${(e as Error).message}\n\n${(e as Error).stack ?? ''}`,
  )
}

if (import.meta.hot) import.meta.hot.accept()
