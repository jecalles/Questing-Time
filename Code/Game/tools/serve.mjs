/**
 * Serve the game locally:  node tools/serve.mjs [port]
 *
 * index.html is written the way a published page is: content only, no
 * doctype or <html>. This wraps it in the same small skeleton the publisher
 * adds, so what you see here is what the shared link shows. It also runs
 * api/here.mjs, so two windows on this address can see each other, and api/save.mjs,
 * if you have run `npm install` in Code/Game. What that saves is gone when this stops.
 *
 * /scenes is a list of every cut scene, to play any of them. /dice.html is for trying out a fight with a handful
 * of dice (hand.js). Neither of them touches your save.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { POST } from '../api/here.mjs';
import { POST as keep } from '../api/save.mjs';
import { GET as stats } from '../api/stats.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] || 5210);
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.ico': 'image/x-icon', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const head = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=manifest href=app.webmanifest>'
  + '<style>:root{color-scheme:light;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style></head><body>';

createServer(async (req, res) => {
  const does = { '/api/here': POST, '/api/save': keep }[req.url];
  if (does && req.method === 'POST') {
    let body = ''; for await (const k of req) { body += k; if (body.length > 100000) { res.writeHead(413).end(); return; } }
    const r = await does(new Request(`http://${req.headers.host}${req.url}`, { method: 'POST', body, headers: { host: req.headers.host, ...(req.headers.origin ? { origin: req.headers.origin } : {}) } }));
    res.writeHead(r.status, { 'content-type': 'application/json' }).end(await r.text()); return;
  }
  if (req.url === '/api/stats') { const r = await stats(); res.writeHead(r.status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(await r.text()); return; }
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const extra = { '/scenes': 'tools/scenes.js', '/dice.html': 'tools/trial.js' }[path];
  const file = join(root, ['/', '\\'].includes(path) || extra ? 'index.html' : /^.dashboard.?$/.test(path) ? 'dashboard/index.html' : path);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    let body = await readFile(file);
    if (file === join(root, 'index.html')) body = head + (extra ? `<script src="${extra}"></script>` : '') + body + '</body></html>';
    res.writeHead(200, { 'content-type': (types[extname(file)] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, () => console.log(`Questing Time! http://localhost:${port}`));
