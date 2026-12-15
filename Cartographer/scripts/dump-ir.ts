/**
 * Run the generator outside the browser and write the geometry IR to disk.
 *
 * The generator has never depended on the DOM — only the renderer does — so
 * this is the whole of what it takes to get the map out as data. The atlas
 * renderer in `atlas/` draws from this file.
 *
 *   npm run ir            # writes out/ir.json
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { parseCity, parseRegion } from '../src/data/load'
import { generateWorld } from '../src/generate/world'
import { clipFailures } from '../src/generate/clip'

// Bundled before it runs, so its own location says nothing. Run from the repo.
const root = process.cwd()
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8')

const started = performance.now()
const ir = generateWorld(parseRegion(read('data/region.yaml')), parseCity(read('data/city.yaml')))
const elapsed = Math.round(performance.now() - started)

// A tenth of a metre is far below anything a renderer can show, and it halves
// the file.
const round = (n: number) => Math.round(n * 10) / 10
const slim = {
  ...ir,
  features: ir.features.map((f) => ({
    ...f,
    points: f.points.map((p) => [round(p[0]), round(p[1])]),
    along: f.along?.map((p) => [round(p[0]), round(p[1])]),
  })),
}

const out = resolve(root, process.argv[2] ?? 'out/ir.json')
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(slim))

const byLayer: Record<string, number> = {}
for (const f of ir.features) byLayer[f.layer] = (byLayer[f.layer] ?? 0) + 1
console.log(`generated in ${elapsed} ms → ${out}`)
console.log('stats   ', JSON.stringify(ir.stats))
console.log('layers  ', JSON.stringify(byLayer))
console.log('bounds  ', JSON.stringify(ir.bounds))
console.log('clipping', JSON.stringify(clipFailures))
if (ir.diag) console.table(ir.diag)
