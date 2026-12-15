/**
 * Capture the print sheets to PNG.
 *
 *   npm run print                 # both sheets, letter size, 300 dpi, into out/plain/
 *   npm run print -- city         # just one
 *   npm run print -- region 150   # at another resolution
 *   npm run print -- --two-page   # 11 x 17, for two letter pages joined
 *
 * Starts the dev server, opens each sheet in headless Chrome at the sheet's own
 * proportions, and screenshots it. Uses the Chrome already on this machine, so
 * there is no browser to download.
 *
 * Label and stroke sizes are in CSS pixels, so the window size sets how big the
 * type is on paper and the device scale factor sets how sharp it is. 100 CSS
 * pixels to the inch puts a 12.5 px label at 9 pt.
 */

import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'

const CSS_PER_INCH = 100
const args = process.argv.slice(2)
// One letter page each by default; --two-page for 11 x 17.
const two = args.includes('--two-page')
const SHEETS = {
  region: { inches: two ? [11, 17] : [8.5, 11], file: 'squishnestashire' },
  city: { inches: two ? [17, 11] : [11, 8.5], file: 'new-squishnesta' },
}

const which = args.filter((a) => a in SHEETS)
const dpi = Number(args.find((a) => /^\d+$/.test(a)) ?? 300)
const bare = args.includes('--bare')
const all = args.includes('--all-names')
const outDir = resolve(process.cwd(), args.find((a) => a.startsWith('--out='))?.slice(6) ?? 'out/plain')
mkdirSync(outDir, { recursive: true })

const server = await createServer({ server: { open: false, port: 5199, strictPort: false }, logLevel: 'error' })
await server.listen()
const base = server.resolvedUrls.local[0]

const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  for (const id of which.length ? which : Object.keys(SHEETS)) {
    const sheet = SHEETS[id]
    const page = await browser.newPage({
      viewport: { width: sheet.inches[0] * CSS_PER_INCH, height: sheet.inches[1] * CSS_PER_INCH },
      deviceScaleFactor: dpi / CSS_PER_INCH,
    })
    page.on('pageerror', (e) => console.error(`[${id}] ${e.message}`))
    const query = `?print=${id}${two ? '&size=tabloid' : ''}${bare ? '&bare=1' : ''}${all ? '&canon=0' : ''}`
    await page.goto(base + query, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => window.__sheetReady === true, null, { timeout: 120_000 })
    const file = resolve(outDir, `${sheet.file}${bare ? '-bare' : ''}.png`)
    await page.screenshot({ path: file, type: 'png' })
    console.log(`${id}: ${sheet.inches.join(' x ')} in at ${dpi} dpi → ${file}`)
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
