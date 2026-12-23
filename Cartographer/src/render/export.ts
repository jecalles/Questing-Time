/**
 * Export. The on-screen view is culled to what you can see; an export is the
 * whole city at one chosen level of detail, which is what you actually want to
 * print or hand to a player.
 */

import type { MapIR, Vec2 } from '../types'
import type { Theme } from './theme'
import { centroid } from '../generate/geometry'

const fmt = (n: number) => (Math.round(n * 100) / 100).toString()
const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&apos;')

const LAYER_ORDER = [
  'farmland', 'field', 'forest', 'canopy', 'peak', 'sea', 'shallows',
  'boundary', 'district', 'hollow', 'waterline', 'water', 'block', 'building',
  'precinct', 'court', 'range', 'keep', 'wall',
  'settlement', 'lane', 'laneline', 'roadway', 'railbed', 'rail',
]
const PER_FEATURE_FILL = new Set(['building', 'field', 'laneline', 'shallows', 'farmland', 'peak'])

function toPath(points: Vec2[], closed: boolean): string {
  if (points.length < 2) return ''
  let d = `M${fmt(points[0][0])} ${fmt(points[0][1])}`
  for (let i = 1; i < points.length; i++) d += `L${fmt(points[i][0])} ${fmt(points[i][1])}`
  return closed ? d + 'Z' : d
}

/**
 * `detail` is a zoom level in LOD terms, and it now also decides *what* is
 * exported. Below the band where the City resolves into streets, the subject is
 * the whole Shire; above it, the City itself. Exporting the region at building
 * detail would be a hundred megabytes of roofs two pixels wide.
 */
export function exportSvg(ir: MapIR, theme: Theme, detail = 4, margin = 80): string {
  const regional = detail < 0.35 && ir.worldBounds
  const bounds = regional && ir.worldBounds ? ir.worldBounds : ir.bounds
  const w = bounds.max[0] - bounds.min[0] + margin * 2
  const h = bounds.max[1] - bounds.min[1] + margin * 2
  const ox = bounds.min[0] - margin
  const oy = bounds.min[1] - margin

  const groups = LAYER_ORDER.map((layer) => {
    const s = theme.styles[layer] ?? {}
    const paths = ir.features
      .filter((f) => f.layer === layer && !f.secret && f.kind !== 'point')
      .filter((f) => f.minZoom === undefined || detail >= f.minZoom)
      .filter((f) => f.maxZoom === undefined || detail <= f.maxZoom)
      .map((f) => {
        const fill = PER_FEATURE_FILL.has(layer)
          ? ` fill="${theme.styles[f.style]?.fill ?? 'none'}"`
          : ''
        return `<path d="${toPath(f.points, f.kind === 'polygon')}"${fill}/>`
      })
    if (!paths.length) return ''
    const attrs = [
      `fill="${s.fill ?? 'none'}"`,
      s.stroke ? `stroke="${s.stroke}"` : '',
      s.width !== undefined ? `stroke-width="${s.width / 2}"` : '',
      'stroke-linejoin="round"',
    ].filter(Boolean).join(' ')
    return `<g data-layer="${layer}" ${attrs}>${paths.join('')}</g>`
  }).join('')

  const L = theme.labels
  const scale = regional ? Math.max(1, w / 4000) : 1
  const labels = ir.features
    .filter((f) => f.layer === 'landmark' && !f.secret && (f.minZoom ?? 0) <= detail)
    .filter((f) => f.maxZoom === undefined || detail <= f.maxZoom)
    .map((f) => {
      const [x, y] = f.points[0]
      return (
        `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(7 * scale)}" fill="${theme.styles.landmark.fill}"` +
        ` stroke="${theme.styles.landmark.stroke}" stroke-width="${fmt(2 * scale)}"/>` +
        `<text x="${fmt(x)}" y="${fmt(y - 15 * scale)}" text-anchor="middle" font-family="${L.family}"` +
        ` font-size="${fmt(22 * scale)}" fill="${L.colour}" paint-order="stroke" stroke="${L.halo}"` +
        ` stroke-width="${fmt(5 * scale)}">${escape(f.name ?? '')}</text>`
      )
    })
  const districtLabels = ir.features
    .filter((f) => f.layer === 'district' && !f.secret && f.name)
    .filter((f) => f.minZoom === undefined || detail >= f.minZoom)
    .map((f) => {
      const [x, y] = centroid(f.points)
      return (
        `<text x="${fmt(x)}" y="${fmt(y)}" text-anchor="middle" font-family="${L.family}"` +
        ` font-size="26" letter-spacing="5" fill="${L.districtColour}" paint-order="stroke"` +
        ` stroke="${L.halo}" stroke-width="5">${escape(f.name!.toUpperCase())}</text>`
      )
    })

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${fmt(ox)} ${fmt(oy)} ${fmt(w)} ${fmt(h)}"` +
    ` width="${Math.round(w)}" height="${Math.round(h)}">` +
    `<rect x="${fmt(ox)}" y="${fmt(oy)}" width="${fmt(w)}" height="${fmt(h)}" fill="${theme.background}"/>` +
    groups + districtLabels.join('') + labels.join('') +
    `</svg>`
  )
}

export function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function svgToPng(svg: string, scale = 2): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('could not rasterise the SVG'))
      img.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = img.width * scale
    canvas.height = img.height * scale
    const ctx = canvas.getContext('2d')!
    ctx.scale(scale, scale)
    ctx.drawImage(img, 0, 0)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas produced no image'))), 'image/png'),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}
