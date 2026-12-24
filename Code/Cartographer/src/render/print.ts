/**
 * Print sheets.
 *
 * The interactive view answers "where is that?" by letting you zoom. A sheet of
 * paper cannot, so a print is a different object: one fixed frame, chosen to
 * hold the whole subject, with the furniture a loose sheet needs to stand on
 * its own — a title, a scale and a north point.
 *
 * Open the app with `?print=region` or `?print=city` to see one. `npm run
 * print` captures both to `out/plain/` at 300 dpi.
 */

import type { MapIR, Vec2 } from '../types'
import type { Theme } from './theme'

export interface Sheet {
  id: 'region' | 'city'
  title: string
  subtitle: string
  /** The ground the sheet shows. */
  frame: { min: Vec2; max: Vec2 }
  /** Sheet size in inches. Two letter pages side by side, or one above another. */
  inches: [number, number]
  /** Length of the scale bar, in metres. */
  scaleBar: number
  /** Labels are judged as though zoomed in this much further. */
  labelBoost: number
  /** How far fields may dissolve toward one wash, 0..1. */
  washCap: number
  /** Type size multiplier, and its weight. A sheet is read at arm's length. */
  labelScale: number
  labelWeight: number
  /** Multiplier for roads, rivers and rail drawn as lines. */
  lineScale: number
  /** How far each district's ground takes the colour of its roofs, 0..1. */
  calm: number
}

/** Grow a box to an aspect ratio about its centre, after padding it. */
function fitTo(b: { min: Vec2; max: Vec2 }, aspect: number, pad: number): { min: Vec2; max: Vec2 } {
  const cx = (b.min[0] + b.max[0]) / 2
  const cy = (b.min[1] + b.max[1]) / 2
  let w = b.max[0] - b.min[0] + pad * 2
  let h = b.max[1] - b.min[1] + pad * 2
  if (w / h < aspect) w = h * aspect
  else h = w / aspect
  return { min: [cx - w / 2, cy - h / 2], max: [cx + w / 2, cy + h / 2] }
}

/**
 * `size` is 'letter' for a single page, or 'tabloid' for 11 x 17 — two letter
 * pages joined. The atlas painter (`atlas/common.py`) uses the same frames, so
 * a plain sheet and a painted one of the same size register exactly.
 */
export function sheetFor(id: string, ir: MapIR, size: 'letter' | 'tabloid' = 'letter'): Sheet | null {
  const two = size === 'tabloid'
  if (id === 'region') {
    // Landscape, because the story runs across it: the line to Seaside leaves
    // south-west, and the road to the Sharp Forest east-north-east, past the
    // last farm and the geese's lake. The City sits west of centre to fit both.
    //
    // On two pages the seam falls in open farm country, six and a half
    // kilometres east of the City.
    const inches: [number, number] = two ? [17, 11] : [11, 8.5]
    const height = 69545
    const width = (height * inches[0]) / inches[1]
    return {
      id: 'region',
      title: 'Squishnestashire',
      subtitle: 'The farm country round the City',
      frame: { min: [6500 - width / 2, -35000], max: [6500 + width / 2, -35000 + height] },
      inches,
      scaleBar: 10000,
      labelBoost: 1,
      washCap: 0.55,
      labelScale: two ? 1.5 : 1.25,
      labelWeight: 700,
      lineScale: two ? 2.3 : 2,
      calm: 0,
    }
  }
  if (id === 'city') {
    // Landscape. Two pages: slid east until the seam lies along the river's
    // north-south reach between the Castle and the Market — the one line
    // through the middle of town with no label on it and no building under it.
    // One page: slid a little west, to keep the Garrison on it.
    const inches: [number, number] = two ? [17, 11] : [11, 8.5]
    const fitted = fitTo(ir.bounds, inches[0] / inches[1], 225)
    const shift = (two ? 400 : -30) - (fitted.min[0] + fitted.max[0]) / 2
    return {
      id: 'city',
      title: 'New Squishnesta',
      subtitle: 'The City, as of the autumn of the envelope',
      frame: {
        min: [fitted.min[0] + shift, fitted.min[1]],
        max: [fitted.max[0] + shift, fitted.max[1]],
      },
      inches,
      scaleBar: 500,
      labelBoost: 2.2,
      washCap: 0,
      labelScale: two ? 1.4 : 1.15,
      labelWeight: 700,
      lineScale: 1,
      calm: 1,
    }
  }
  return null
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Title block, scale bar and north point, in screen pixels. */
export function furniture(sheet: Sheet, width: number, height: number, theme: Theme): string {
  const L = theme.labels
  const ink = L.colour
  const paper = L.halo
  const pxPerMetre = width / (sheet.frame.max[0] - sheet.frame.min[0])
  const m = 34 // margin

  // --- title block, top left
  const tw = Math.max(sheet.title.length * 19, sheet.subtitle.length * 6.1) + 44
  const title =
    `<g transform="translate(${m},${m})">` +
    `<rect width="${tw}" height="74" fill="${paper}" fill-opacity="0.92" stroke="${ink}" stroke-width="1.4"/>` +
    `<rect x="4" y="4" width="${tw - 8}" height="66" fill="none" stroke="${ink}" stroke-width="0.5"/>` +
    `<text x="${tw / 2}" y="38" text-anchor="middle" font-family="${L.family}" font-size="25"` +
    ` letter-spacing="3.5" fill="${ink}">${esc(sheet.title.toUpperCase())}</text>` +
    `<text x="${tw / 2}" y="58" text-anchor="middle" font-family="${L.family}" font-size="11.5"` +
    ` font-style="italic" fill="${ink}">${esc(sheet.subtitle)}</text>` +
    `</g>`

  // --- scale bar, bottom left
  const bar = sheet.scaleBar * pxPerMetre
  const label = sheet.scaleBar >= 1000 ? `${sheet.scaleBar / 1000} km` : `${sheet.scaleBar} m`
  const half = sheet.scaleBar >= 1000 ? `${sheet.scaleBar / 2000}` : `${sheet.scaleBar / 2}`
  const sy = height - m - 16
  const scale =
    `<g transform="translate(${m},${sy})">` +
    `<rect x="-10" y="-22" width="${bar + 20}" height="40" fill="${paper}" fill-opacity="0.9"` +
    ` stroke="${ink}" stroke-width="0.6"/>` +
    `<rect x="0" y="0" width="${bar / 2}" height="6" fill="${ink}"/>` +
    `<rect x="${bar / 2}" y="0" width="${bar / 2}" height="6" fill="${paper}" stroke="${ink}" stroke-width="1"/>` +
    `<rect x="0" y="0" width="${bar}" height="6" fill="none" stroke="${ink}" stroke-width="1"/>` +
    `<text x="0" y="-6" font-family="${L.family}" font-size="10.5" fill="${ink}">0</text>` +
    `<text x="${bar / 2}" y="-6" text-anchor="middle" font-family="${L.family}" font-size="10.5"` +
    ` fill="${ink}">${half}</text>` +
    `<text x="${bar}" y="-6" text-anchor="end" font-family="${L.family}" font-size="10.5"` +
    ` fill="${ink}">${label}</text>` +
    `</g>`

  // --- north point, top right
  const nx = width - m - 30
  const ny = m + 44
  const north =
    `<g transform="translate(${nx},${ny})">` +
    `<circle r="30" fill="${paper}" fill-opacity="0.9" stroke="${ink}" stroke-width="0.8"/>` +
    `<path d="M0 -24 L7 6 L0 1 L-7 6 Z" fill="${ink}"/>` +
    `<path d="M0 24 L5 4 L0 8 L-5 4 Z" fill="none" stroke="${ink}" stroke-width="0.9"/>` +
    `<text x="0" y="-33" text-anchor="middle" font-family="${L.family}" font-size="13" fill="${ink}"` +
    ` paint-order="stroke" stroke="${paper}" stroke-width="3">N</text>` +
    `</g>`

  // --- neat line
  const frame =
    `<rect x="9" y="9" width="${width - 18}" height="${height - 18}" fill="none" stroke="${ink}"` +
    ` stroke-width="2.2"/>` +
    `<rect x="15" y="15" width="${width - 30}" height="${height - 30}" fill="none" stroke="${ink}"` +
    ` stroke-width="0.6"/>`

  return frame + title + scale + north
}
