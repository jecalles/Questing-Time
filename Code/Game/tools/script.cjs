/*
 * Takes the words of a scene out of world.js as a script that a writer can read, and puts new ones back.
 *
 *   node --expose-internals tools/script.cjs extract world.js parlour > parlour.txt
 *   node --expose-internals tools/script.cjs apply world.js edits.json
 *
 * Each line has an ID, which is its position in the file, so apply the edits to the same world.js that
 * they were taken from. edits.json is { ID: new words }. Only the words between the quotes change.
 * The parser is the one inside Node, so there is still nothing to install. To do another scene, add it to SCENES.
 */
const fs = require('fs'), acorn = require('internal/deps/acorn/acorn/dist/acorn');
const [,, mode, file, arg] = process.argv, src = fs.readFileSync(file, 'utf8');
const SCENES = {
  butcher: { npcs: ['bill'], props: ['kitchens'], maps: ['butchers'] },
  parlour: { npcs: ['nonna', 'munge', 'slomo', 'ziggy', 'don'], props: ['cat', 'gunstand'], maps: ['parlour'] },
  depot: { npcs: ['phineas', 'dagny', 'ottar', 'tock', 'rivet', 'bramblebeard'], props: ['tallfence', 'complaints', 'mug', 'payclock', 'track', 'cargocar', 'chaincar', 'pointslever', 'cartable'], maps: ['depot'] },
};
const TEXT = new Set(['say', 'label', 'shrug', 'none', 'sub', 'text']);
const ast = acorn.parse(src, { ecmaVersion: 'latest' });
const key = (p) => p.key && (p.key.name || p.key.value), prop = (o, k) => o.properties.find((p) => p.type === 'Property' && key(p) === k);
const S = (n) => src.slice(n.start, n.end);
const kids = (n) => Object.entries(n).filter(([k]) => !['type', 'start', 'end'].includes(k)).flatMap(([, v]) => Array.isArray(v) ? v : [v]).filter((v) => v && typeof v.type === 'string');
const id = (n) => 'L' + n.start; // positions are stable for as long as the file is
const isText = (n) => (n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateLiteral';
const raw = (n) => n.type === 'Literal' ? n.value : src.slice(n.start + 1, n.end - 1).replace(/\\(['`"])/g, '$1');
const found = [];
function lines(node, tag, d, out, who) {
  // every text literal under a text-bearing property, wherever the logic puts it
  if (isText(node)) { const t = raw(node); if (/[a-z]/i.test(t)) { found.push(node); out.push(`${'  '.repeat(d)}[${id(node)}] ${tag}: ${t}`); }
    if (node.type === 'TemplateLiteral') node.expressions.forEach((e) => lines(e, tag + ' (goes inside the line above)', d + 1, out, who)); return; }
  if (node.type === 'ConditionalExpression') { out.push(`${'  '.repeat(d)}{if ${S(node.test)}}`); lines(node.consequent, tag, d, out, who); out.push(`${'  '.repeat(d)}{otherwise}`); lines(node.alternate, tag, d, out, who); return; }
  if (node.type === 'LogicalExpression' && /say|: \[/.test(S(node.left))) { lines(node.left, tag, d, out, who); out.push(`${'  '.repeat(d)}{otherwise}`); lines(node.right, tag, d, out, who); return; }
  if (node.type === 'LogicalExpression') { out.push(`${'  '.repeat(d)}{if ${S(node.left)}}`); lines(node.right, tag, d, out, who); return; }
  if (node.type === 'BinaryExpression') return;
  if (node.type === 'MemberExpression') return lines(node.object, tag, d, out, who);
  if (node.type === 'Property') { out.push(`${'  '.repeat(d)}{case ${key(node)}}`); return lines(node.value, tag, d, out, who); }
  if (['ArrayExpression', 'ObjectExpression', 'ArrowFunctionExpression', 'CallExpression', 'SpreadElement'].includes(node.type)) kids(node).forEach((k) => k.type !== 'Identifier' && lines(k, tag, d, out, who));
}
function walk(n, d, out, who) {
  const pad = '  '.repeat(d);
  if (n.type === 'ObjectExpression') {
    const w = prop(n, 'who'), speaker = w ? (w.value.value === '' ? 'NARRATION' : String(w.value.value).toUpperCase()) : who, iff = prop(n, 'if');
    if (iff) out.push(`${pad}{only if ${S(iff.value).replace(/\s+/g, ' ').slice(0, 160)}}`);
    const isCheck = prop(n, 'dc'), isDrink = prop(n, 'foe');
    for (const p of n.properties) {
      if (p.type !== 'Property') { walk(p.argument || p, d, out, who); continue; }
      const k = key(p);
      if (['if', 'who', 'src', 'look', 'id', 'map', 'name', 'codex', 'faction', 'fx', 'mark', 'learn', 'when'].includes(k)) continue;
      if (TEXT.has(k)) { lines(p.value, k === 'say' ? speaker : k === 'label' ? (isCheck || isDrink ? 'ROLL' : 'CHOICE') : k === 'shrug' ? `${speaker} (when asked something they don't know)` : k === 'none' ? 'NARRATION (nothing noticed)' : k === 'sub' ? 'PLACE SUBTITLE' : speaker, d, out, speaker); continue; }
      if (k === 'about') { out.push(`${pad}--- WHEN ASKED ABOUT:`); for (const a of p.value.properties) { out.push(`${pad}  (${key(a)})`); walk(a.value, d + 2, out, who); } continue; }
      if (['pass', 'fail', 'win', 'lose'].includes(k)) out.push(`${pad}  <${k}>`);
      if (k === 'tiers') { out.push(`${pad}  <noticed more, the higher you roll>`); lines(p.value, 'NARRATION', d + 1, out, who); continue; }
      walk(p.value, d + (['then', 'pass', 'fail', 'win', 'lose', 'menu', 'else'].includes(k) ? 1 : 0), out, who);
    }
    return;
  }
  if (n.type === 'ConditionalExpression') { out.push(`${pad}{if ${S(n.test).slice(0, 160)}}`); walk(n.consequent, d, out, who); out.push(`${pad}{otherwise}`); walk(n.alternate, d, out, who); return; }
  if (n.type === 'IfStatement') { out.push(`${pad}{if ${S(n.test).slice(0, 160)}}`); walk(n.consequent, d, out, who); if (n.alternate) { out.push(`${pad}{otherwise}`); walk(n.alternate, d, out, who); } return; }
  if (n.type === 'CallExpression') {
    const c = S(n.callee), pick = /\.token$/.test(c) ? [0, 'POP-UP (you get a Determination Token)'] : /\.shift$/.test(c) ? [2, 'POP-UP (what changed your standing)'] : /\.travel$/.test(c) ? [4, 'TRAVEL SCREEN'] : null;
    if (pick && n.arguments[pick[0]]) { lines(n.arguments[pick[0]], pick[1], d, out, who); return; }
    if (c === 'meet') { out.push(`${pad}<first meeting>`); walk(n.arguments[1], d, out, who); out.push(`${pad}<every time after>`); n.arguments.slice(2).forEach((a) => walk(a, d, out, who)); return; }
  }
  if (n.type === 'VariableDeclarator' && n.init) { if (/\bsay\b/.test(S(n.init))) { out.push(`${pad}{"${n.id.name}", used below}`); walk(n.init, d, out, who); } return; }
  kids(n).forEach((k) => walk(k, d, out, who));
}
if (mode === 'extract') {
  const sc = SCENES[arg], out = [];
  const visit = (n) => {
    if (n.type === 'ObjectExpression') { const i = prop(n, 'id'), m = prop(n, 'map'), nm = prop(n, 'name'); if (i && m && nm && prop(n, 'talk') && sc.npcs.includes(i.value.value)) { out.push('', `=== ${nm.value.value}`); walk(n, 0, out, nm.value.value.toUpperCase()); return; } }
    if (n.type === 'AssignmentExpression' && sc.maps.some((m) => S(n.left) === 'maps.' + m)) { out.push('', '=== THE PLACE ITSELF'); for (const k of ['sub', 'signs', 'bumps']) { const p = prop(n.right, k); if (p) { if (k === 'sub') lines(p.value, 'PLACE SUBTITLE', 0, out); else p.value.properties.forEach((q) => { const v = q.value; const t = isText(v) ? v : prop(v, 'say').value; lines(t, k === 'signs' ? 'A SIGN' : 'NARRATION (walking into it)', 0, out); }); } } return; }
    if (n.type === 'Property' && sc.npcs.includes(key(n)) && !(n.value.type === 'ObjectExpression' && prop(n.value, 'kind')) && n.start > src.indexOf('const magic') - 1e9 && /[A-Z][a-z' ]+ [a-z]/.test(S(n.value)) && !['Literal', 'TemplateLiteral'].includes(n.value.type)) {
      const o = n.value, wx = o.type === 'ObjectExpression' && prop(o, 'rain'); out.push('', `=== ${key(n).toUpperCase()}, ELSEWHERE${wx ? ' (what they say about the weather, instead of hello)' : ''}  <${src.slice(0, n.start).split('\n').length}>`);
      if (wx) lines(o, key(n).toUpperCase(), 0, out); else if (o.type === 'ObjectExpression') o.properties.forEach((q) => { out.push(`(${key(q)})`); walk(q.value, 1, out, key(n).toUpperCase()); }); else walk(o, 0, out, key(n).toUpperCase()); return; }
    if (n.type === 'Property' && sc.props.includes(key(n)) && ['ArrayExpression'].includes(n.value.type) && /who: ''|look:|menu/.test(S(n.value))) { out.push('', `=== THING YOU CAN LOOK AT: ${key(n)}`); walk(n.value, 0, out, 'NARRATION'); return; }
    kids(n).forEach(visit);
  };
  visit(ast); console.log(out.join('\n').trim());
} else {
  const edits = JSON.parse(fs.readFileSync(arg, 'utf8')), at = new Map(); (function all(n) { if (isText(n)) at.set(id(n), n); kids(n).forEach(all); })(ast);
  let s = src, n = 0; const spots = [];
  for (const [k, v] of Object.entries(edits).sort((a, b) => b[0].slice(1) - a[0].slice(1))) {
    const node = at.get(k); if (!node) throw Error('no line ' + k);
    if (node.type === 'TemplateLiteral') { // only the words change: whatever is inside ${} is put back from the file
      const parts = ['']; for (let i = 0; i < v.length; i++) { if (v[i] === '$' && v[i + 1] === '{') { let d = 0; for (i++; i < v.length; i++) { if (v[i] === '{') d++; if (v[i] === '}' && !--d) break; } parts.push(''); } else parts[parts.length - 1] += v[i]; }
      if (parts.length !== node.quasis.length) throw Error('lost a ${} in ' + k + ': ' + v);
      for (let i = parts.length - 1; i >= 0; i--) spots.push([node.quasis[i].start, node.quasis[i].end, parts[i].replace(/\\/g, '\\\\').replace(/`/g, '\\`')]);
      n++; continue;
    }
    if (v === raw(node)) continue;
    spots.push([node.start, node.end, "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, ' ') + "'"]); n++;
  }
  for (const [a, b, t] of spots.sort((x, y) => y[0] - x[0])) s = s.slice(0, a) + t + s.slice(b);
  fs.writeFileSync(file, s); console.log(n, 'lines changed');
}
