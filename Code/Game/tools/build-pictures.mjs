/*
 * Make the two pictures for outside the game: share.png, one frame of the
 * landing screen for a link to show, and icon.png, the Board. The game itself
 * does not use either of them. Both come from the game's own drawing code, so
 * run this again when the hilltop changes: node tools/build-pictures.mjs
 *
 * It needs Google Chrome, and looks where a Mac keeps it. Anywhere else, say
 * where it is: CHROME=/path/to/chrome node tools/build-pictures.mjs
 *
 * share.png shows the players' own characters. Nothing goes on a public page
 * until each of them has said yes to theirs.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const game = join(dirname(fileURLToPath(import.meta.url)), '..'), chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const src = (f) => `<script src="${pathToFileURL(join(game, f)).href}"></script>`;
const page = (w, h, scale, scripts, draw) => `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}canvas{display:block;image-rendering:pixelated;width:${w}px;height:${h}px}</style><body><canvas width="${w / scale}" height="${h / scale}"></canvas>${scripts.map(src).join('')}<script>const g = document.querySelector('canvas').getContext('2d'); g.imageSmoothingEnabled = false; (${draw})(g);</script>`;

/** An evening on the hill, before anybody has mended the bridge. */
const share = (g) => {
  window.QT_ART.buildArt();
  window.QT_LANDING.draw(g, 4000, { VW: 400, VH: 210, hour: 19.4, weather: null, moon: { phase: 2, text: '' }, bridged: false, still: true });
};
/** The Board, on 32 by 32 so that it still reads in a browser tab. The corners can be cut off: phones do. */
const icon = (g) => {
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  ['#8fd3f0', '#a6def0', '#c4e9ec', '#e4f2de'].forEach((c, i) => R(0, i * 6, 32, 6, c));
  R(0, 24, 32, 8, '#8ccb5e'); R(0, 24, 32, 1, '#b4e07a'); R(0, 29, 32, 3, '#6fb050'); for (const [x, y] of [[2, 26], [28, 27], [12, 30], [21, 29]]) R(x, y, 2, 1, '#b4e07a');
  R(5, 28, 22, 1, '#5a9448'); // its shadow
  for (const x of [6, 23]) { R(x, 10, 3, 19, '#5b2f2a'); R(x, 10, 2, 18, '#a86c42'); R(x, 10, 1, 18, '#d29a62'); }
  R(4, 9, 24, 16, '#5b2f2a'); R(5, 10, 22, 14, '#a86c42'); R(6, 11, 20, 12, '#d9a872'); R(6, 11, 20, 1, '#a86c42');
  for (let y = 0; y < 6; y++) { const w = 16 + y * 2; R(16 - w / 2 - 1, 4 + y, w + 2, 1, '#6e2a4c'); R(16 - w / 2, 4 + y, w, 1, y < 2 ? '#ff9fb4' : y === 4 ? '#b8486a' : '#e8688a'); } R(8, 3, 16, 1, '#6e2a4c'); R(4, 10, 24, 1, '#6e2a4c');
  const paper = (x, y, w, h, c, pin) => { R(x + 1, y + 1, w, h, '#9a6440'); R(x, y, w, h, c); for (let k = 2; k < h - 1; k += 2) R(x + 1, y + k, w - 2, 1, '#b08a90'); R(x + (w >> 1), y, 1, 1, pin); };
  paper(7, 12, 5, 6, '#fff3cf', '#e0483e'); paper(13, 12, 6, 9, '#fffdf6', '#3f8fd0'); paper(20, 13, 5, 6, '#ffb3d0', '#e0483e'); R(8, 19, 4, 3, '#ffe07a'); R(21, 20, 4, 2, '#bfeedd');
};

const dir = mkdtempSync(join(tmpdir(), 'qt-pictures-'));
/** Chrome draws the page and takes its picture. It is told to stop if it has not finished in half a minute. */
const snap = (name, w, h, html) => new Promise((done, fail) => {
  const from = join(dir, name + '.html'), to = join(dir, name); writeFileSync(from, html);
  const p = spawn(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--no-first-run', `--user-data-dir=${join(dir, 'profile-' + name)}`, '--enable-logging=stderr', `--window-size=${w},${h}`, `--screenshot=${to}`, pathToFileURL(from).href], { stdio: ['ignore', 'ignore', 'pipe'] });
  let said = ''; const late = setTimeout(() => p.kill(), 30000); p.stderr.on('data', (d) => { said += d; }); p.on('error', fail);
  p.on('close', () => {
    clearTimeout(late); const oops = said.split('\n').find((l) => /CONSOLE.*Uncaught/.test(l)); if (oops) return fail(new Error(`${name}: ${oops}`));
    let png; try { png = readFileSync(to); } catch { return fail(new Error(`${name}: Chrome made no picture`)); }
    if (png.readUInt32BE(16) !== w || png.readUInt32BE(20) !== h) return fail(new Error(`${name}: came out ${png.readUInt32BE(16)} by ${png.readUInt32BE(20)}, not ${w} by ${h}`));
    writeFileSync(join(game, name), png); console.log(`${name}  ${w} by ${h}, ${Math.round(png.length / 1024)} KB`); done();
  });
});
try {
  await Promise.all([
    snap('share.png', 1200, 630, page(1200, 630, 3, ['art.js', 'atlas.js', 'chart.js', 'landing.js'], share)),
    snap('icon.png', 512, 512, page(512, 512, 16, [], icon)),
  ]);
} catch (e) { console.error(e.code === 'ENOENT' ? `No Chrome at ${chrome}. Set CHROME to where it is.` : e.message); process.exitCode = 1; } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
