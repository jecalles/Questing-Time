/**
 * Put together the folder for the public page:
 *
 *   node Code/Game/tools/build-site.mjs <folder> [https://the.address]
 *
 * It only writes a folder. Nothing goes on the internet from here: how to put it
 * up is under "The public page" in EXPANSION.md.
 *
 * index.html is written the way the artifact page wants it, with no doctype or
 * head. This writes them in, with what a link shows when somebody shares it,
 * and copies only what the page loads. The tools and the plans stay behind.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const game = join(dirname(fileURLToPath(import.meta.url)), '..');
const [to, address = 'https://qt.aeldritch.com'] = process.argv.slice(2);
if (!to) { console.error('Say which folder to write: node Code/Game/tools/build-site.mjs <folder> [address]'); process.exit(1); }
const out = resolve(to);
if (out === resolve(game) || resolve(game).startsWith(out + '/')) { console.error('Not there: the game is in it.'); process.exit(1); }
if (existsSync(out) && readdirSync(out).length && !existsSync(join(out, 'share.png'))) { console.error(`${out} has something else in it.`); process.exit(1); }

const title = 'Questing Time!';
const about = 'A city that runs on magic, money and candy. Somebody has to clean up after the party. A small game for a browser, set in New Squishnesta, the world of the Questing Time campaign.';
const page = readFileSync(join(game, 'index.html'), 'utf8').replace(/<title>.*?<\/title>\n?/, '').replace(/<meta name="claude:[^>]*>\n?/g, '');
const cut = page.indexOf('</style>') + '</style>'.length;
if (cut < 20 || /<!doctype|<head|<body/i.test(page)) { console.error('index.html has changed shape. Look at it, and then at this script.'); process.exit(1); }

const site = address.replace(/\/$/, '');
const head = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${about}">
<meta name="theme-color" content="#1a1224">
<link rel="icon" href="favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/png" href="icon.png" sizes="512x512">
<link rel="apple-touch-icon" href="icon.png">
<link rel="manifest" href="app.webmanifest">
<link rel="canonical" href="${site}/">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:url" content="${site}/">
<meta property="og:image" content="${site}/share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Six travellers round a fire on a hilltop at dusk, looking out over a city with a castle.">
<meta name="twitter:card" content="summary_large_image">
<style>:root{color-scheme:light;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style>
`;
const html = `${head}${page.slice(0, cut)}\n</head>\n<body>\n<noscript>This is a game, and it needs JavaScript.</noscript>\n${page.slice(cut).trim()}\n</body>\n</html>\n`;

const files = [...page.matchAll(/<script src="([\w-]+\.js)"/g)].map((k) => k[1]).concat('share.png', 'icon.png', 'icon-app.png', 'favicon.ico', 'app.webmanifest');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'index.html'), html);
mkdirSync(join(out, 'api'), { recursive: true });
files.push('api/here.mjs'); // who else is in the world. It needs a Redis beside it on Vercel: see the top of that file
files.push('api/save.mjs', 'api/_db.mjs', 'package.json', 'package-lock.json'); // saved games, which need a Postgres. Vercel installs the driver for it
files.push('api/stats.mjs', 'dashboard/index.html'); mkdirSync(join(out, 'dashboard'), { recursive: true }); // how everybody is getting on
copyFileSync(join(game, 'tools/trial.js'), join(out, 'trial.js')); // a fight that is being tried out, at /dice.html. Nothing links to it, and it keeps nothing
writeFileSync(join(out, 'dice.html'), html.replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"').replace('<script src=', '<script src="trial.js"></script>\n<script src='));
for (const f of files) copyFileSync(join(game, f), join(out, f));
console.log(`${files.length + 3} files in ${out}, for ${site}. Nothing has been put on the internet.`);
