/**
 * Make favicon.ico, the Board in a browser tab, and icon-app.png, the Board as an installed app:
 *
 *   node Code/Game/tools/build-icons.mjs
 *
 * favicon.ico holds three sizes. 32 and 48 come from icon.png, which build-pictures.mjs
 * draws on a grid of 32, so run this after that. 16 is too small for the notes
 * on the Board to be read, so it has a drawing of its own, below.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, inflateSync } from 'node:zlib';

const game = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The pixels of a plain 8-bit PNG, as [r, g, b] by x and y. */
function open(file) {
  const b = readFileSync(file), w = b.readUInt32BE(16), h = b.readUInt32BE(20), step = { 2: 3, 6: 4 }[b[25]], parts = [];
  if (b[24] !== 8 || !step || b[28]) throw new Error(`${file} is not the kind of PNG this reads.`);
  for (let i = 8; i < b.length; i += 12 + b.readUInt32BE(i)) if (b.toString('latin1', i + 4, i + 8) === 'IDAT') parts.push(b.subarray(i + 8, i + 8 + b.readUInt32BE(i)));
  const raw = inflateSync(Buffer.concat(parts)), line = w * step, px = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) {
    const kind = raw[y * (line + 1)];
    for (let x = 0; x < line; x++) {
      const at = y * line + x, left = x >= step ? px[at - step] : 0, up = y ? px[at - line] : 0, both = x >= step && y ? px[at - line - step] : 0;
      const p = left + up - both, a = Math.abs(p - left), c = Math.abs(p - up), d = Math.abs(p - both);
      px[at] = raw[y * (line + 1) + 1 + x] + [0, left, up, (left + up) >> 1, a <= c && a <= d ? left : c <= d ? up : both][kind];
    }
  }
  return { w, h, at: (x, y) => [...px.subarray((y * w + x) * step, (y * w + x) * step + 3)] };
}

const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = TABLE[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(name, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length); out.write(name, 4, 'latin1'); data.copy(out, 8); out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
/** A square PNG, n across. `at(x, y)` is [r, g, b], or null for nothing there. */
function png(n, at) {
  const head = Buffer.alloc(13), raw = Buffer.alloc((n * 4 + 1) * n);
  head.writeUInt32BE(n, 0); head.writeUInt32BE(n, 4); head[8] = 8; head[9] = 6;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = at(x, y); if (c) raw.set([...c, 255], y * (n * 4 + 1) + 1 + x * 4); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// The Board at 16 by 16: a roof, a frame, two notes and its legs, with nothing behind it.
const INK = { D: '#6b2348', P: '#ffa0b0', R: '#e8688a', B: '#5e2d2a', W: '#dba76f', N: '#fffdf8', K: '#ffb0d0', Y: '#ffe07a', L: '#a8683e' };
const SMALL = [
  '................',
  '...DDDDDDDDDD...',
  '..DPPPPPPPPPPD..',
  '.DPRRRRRRRRRRPD.',
  'DRRRRRRRRRRRRRRD',
  'DDDDDDDDDDDDDDDD',
  '.BWWWWWWWWWWWWB.',
  '.BWNNNNWWKKKKWB.',
  '.BWNNNNWWKKKKWB.',
  '.BWNNNNWWKKKKWB.',
  '.BWNNNNWWWWWWWB.',
  '.BWNNNNWWYYYYWB.',
  '.BWWWWWWWYYYYWB.',
  '.BBBBBBBBBBBBBB.',
  '..LB........LB..',
  '..LB........LB..',
];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
if (SMALL.length !== 16 || SMALL.some((r) => r.length !== 16)) throw new Error('The small one is not 16 by 16.');

const big = open(join(game, 'icon.png')), cell = big.w / 32;
if (big.w !== big.h || !Number.isInteger(cell)) throw new Error('icon.png is not on a grid of 32.');
const from = (x, y) => big.at(Math.floor((x + 0.5) * cell), Math.floor((y + 0.5) * cell));
/** Three out of every two would be uneven, so 48 mixes each pixel's neighbours instead. */
const mixed = (n) => (x, y) => {
  const sum = [0, 0, 0], s = big.w / n, k = 4;
  for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) big.at(Math.floor((x + (i + 0.5) / k) * s), Math.floor((y + (j + 0.5) / k) * s)).forEach((v, c) => { sum[c] += v; });
  return sum.map((v) => Math.round(v / (k * k)));
};

const sizes = [[16, png(16, (x, y) => (INK[SMALL[y][x]] ? rgb(INK[SMALL[y][x]]) : null))], [32, png(32, from)], [48, png(48, mixed(48))]];
const index = Buffer.alloc(6 + 16 * sizes.length);
index.writeUInt16LE(1, 2); index.writeUInt16LE(sizes.length, 4);
let at = index.length;
sizes.forEach(([n, data], i) => {
  const o = 6 + i * 16;
  index[o] = n; index[o + 1] = n; index.writeUInt16LE(1, o + 4); index.writeUInt16LE(32, o + 6); index.writeUInt32LE(data.length, o + 8); index.writeUInt32LE(at, o + 12);
  at += data.length;
});
writeFileSync(join(game, 'favicon.ico'), Buffer.concat([index, ...sizes.map(([, d]) => d)]));
console.log(`favicon.ico: ${sizes.map(([n]) => n).join(', ')}, ${at} bytes`);

// An installed app's icon gets cut to a circle or a rounded square, whichever the phone likes, so
// this one has the Board smaller, with more sky, grass and air round it: 12 to a square, not 16.
const edge = (v) => Math.max(0, Math.min(31, Math.floor((v - 64) / 12)));
writeFileSync(join(game, 'icon-app.png'), png(512, (x, y) => from(edge(x), edge(y))));
console.log('icon-app.png: 512');
if (process.argv[2]) for (const [n, d] of sizes) writeFileSync(join(process.argv[2], `icon-${n}.png`), d); // to look at them
