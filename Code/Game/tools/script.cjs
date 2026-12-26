/*
 * Takes the words out of world.js or heart.js as a script that a writer can read, and puts new ones back.
 *
 *   node --expose-internals tools/script.cjs extract world.js            > everything.txt
 *   node --expose-internals tools/script.cjs extract world.js seaside    > seaside.txt    (a map, or a person's name)
 *   node --expose-internals tools/script.cjs apply world.js edits.json
 *
 * Each line has an ID, which is its position in the file, so apply the edits to the same file that they were
 * taken from. edits.json is { ID: new words }. Only the words between the quotes change: any code inside ${} is
 * kept from the file, and nothing is written if an edit has lost some. Lines marked said, quote, exact, book,
 * heard or drowned aren't in the script, because they belong to somebody. The parser is the one inside Node, so
 * there is still nothing to install.
 */
const fs=require('fs'),path=require('path'),acorn=require('internal/deps/acorn/acorn/dist/acorn');
const [,,mode,file,arg]=process.argv,src=fs.readFileSync(file,'utf8'),heart=/heart/.test(file);
// which map each person and each thing is on
const W=(()=>{global.window=global;const p=path.resolve(path.dirname(file));require(p+'/world.js');const Q=window.QT_WORLD;require(p+'/heart.js');const o={who:{},use:{}};for(const n of Q.npcs)o.who[n.id]=o.who[n.id]||n.map;for(const m in Q.maps)for(const r of Q.maps[m].rows)for(const c of r){const t=Q.legend[c];if(t&&t.use&&!o.use[t.use])o.use[t.use]=m;}return o;})();
const ast=acorn.parse(src,{ecmaVersion:'latest'});
const nk=p=>p.key&&String(p.key.name??p.key.value),prop=(o,k)=>o.type==='ObjectExpression'?o.properties.find(p=>p.type==='Property'&&nk(p)===k):null,S=n=>src.slice(n.start,n.end),line=n=>src.slice(0,n.start).split('\n').length;
const kids=n=>Object.entries(n).filter(([k])=>!['type','start','end'].includes(k)).flatMap(([,v])=>Array.isArray(v)?v:[v]).filter(v=>v&&typeof v.type==='string');
const isT=n=>(n.type==='Literal'&&typeof n.value==='string')||n.type==='TemplateLiteral',raw=n=>n.type==='Literal'?n.value:src.slice(n.start+1,n.end-1).replace(/\\(['`"])/g,'$1');
const SKIP=new Set(['src','sheet','at','codex','voice','heart','approved','id','map','look','fx','mark','learn','faction','music','amb','rows','place','quote','vault','go','side','die','stat','use','g','kind','cat','to','quest','mood','color','colour','window','emblem','made','stock','warps'.slice(0,0),'name']);
const NOCALL=/^(quote|said|book|require|S\.|W\.|document|plot|same|tile|put|fill|many|house|room|api\.(give|take|setQuest|reach|carriedOut|has)|a\.(give|take|setQuest|reach))/;
const words=t=>/[a-z]{2}/i.test(t)&&(/[a-z'",.!?] +["'(a-z$0-9]/i.test(t)||/[.!?]$/.test(t));
const covered=new Set(),SPEAK={say:1,shrug:1,label:1,none:1};
function text(n,tag,d,out){const t=raw(n);if(!/[a-z]/i.test(n.type==='Literal'?t:n.quasis.map(q=>q.value.cooked).join('')))return;covered.add(n.start);out.push(`${'  '.repeat(d)}[${heart?'H':'L'}${n.start}] ${tag}: ${t.replace(/\n/g,' ')}`);if(n.type==='TemplateLiteral')n.expressions.forEach(e=>walk(e,d+1,out,'INSIDE THE LINE ABOVE',1));}
function walk(n,d,out,who,inText){
  const pad='  '.repeat(d);
  if(isT(n)){if(inText||words(raw(n)))text(n,who,d,out);return;}
  if(n.type==='TemplateElement')return;
  if(n.type==='BinaryExpression'&&!['+'].includes(n.operator))return;
  if(n.type==='ConditionalExpression'||n.type==='IfStatement'){const a=[],b=[];walk(n.consequent,d,a,who,inText);if(n.alternate)walk(n.alternate,d,b,who,inText);walk(n.test,d,[],who);if(a.length||b.length){out.push(`${pad}{if ${S(n.test).replace(/\s+/g,' ').slice(0,140)}}`,...a);if(b.length)out.push(`${pad}{otherwise}`,...b);}return;}
  if(n.type==='LogicalExpression'){const a=[],b=[];walk(n.left,d,a,who,inText);walk(n.right,d,b,who,inText);if(a.length)out.push(...a,`${pad}{otherwise}`);else if(b.length)out.push(`${pad}{if ${S(n.left).replace(/\s+/g,' ').slice(0,120)}}`);out.push(...b);return;}
  if(n.type==='CallExpression'){
    const c=S(n.callee);if(NOCALL.test(c)&&!isT(n.callee)&&n.callee.type==='Identifier'||/^(api|a|W)\.(give|take|setQuest|reach|carriedOut|has|heal|earn)$/.test(c)){n.arguments.filter(x=>!isT(x)).forEach(x=>walk(x,d,out,who));return;}
    const pick=/\.token$/.test(c)?[0,'POP-UP (you get a Determination Token)']:/\.shift$/.test(c)?[2,'POP-UP (what changed your standing)']:/\.(travel|ride)$/.test(c)?[4,'TRAVEL SCREEN']:null;
    if(pick){n.arguments.forEach((a,i)=>isT(a)?(words(raw(a))&&text(a,pick[1],d,out)):walk(a,d,out,pick[1],0));return;}
    if(c==='meet'){out.push(pad+'<first meeting>');walk(n.arguments[1],d,out,who);out.push(pad+'<every time after>');n.arguments.slice(2).forEach(a=>walk(a,d,out,who));return;}
    if(/^(n0|tell)$/.test(c)){n.arguments.forEach((a,i)=>walk(a,d,out,i?who:'NARRATION',!i));return;}
    if(/^(note)$/.test(c)){n.arguments.forEach(a=>walk(a,d,out,'A LETTER',0));return;}
    if(/^(includes|startsWith|join|replace|split|push|querySelector|test|match|filter)$/.test(c.split('.').pop())&&n.callee.type==='MemberExpression'){walk(n.callee.object,d,out,who,inText);n.arguments.filter(a=>!isT(a)).forEach(a=>walk(a,d,out,who,inText));return;}
  }
  if(n.type==='VariableDeclarator'&&n.init){const a=[];walk(n.init,d,a,who);if(a.length)out.push(`${pad}{"${S(n.id).slice(0,40)}", used elsewhere}`,...a);return;}
  if(n.type==='ObjectExpression'){
    const w=prop(n,'who'),sp=w?(isT(w.value)?(w.value.value===''?'NARRATION':String(raw(w.value)).toUpperCase()):who):who,iff=prop(n,'if');
    if(w&&!isT(w.value))walk(w.value,d,out,'SPEAKER NAME');
    if(iff)out.push(`${pad}{only if ${S(iff.value).replace(/\s+/g,' ').slice(0,140)}}`);
    const roll=prop(n,'dc')||prop(n,'foe'),drowned=prop(n,'drowned');
    for(const p of n.properties){if(p.type!=='Property'){walk(p.argument||p,d,out,sp);continue;}
      const k=nk(p);if(k==='if'||k==='who'||(SKIP.has(k)&&!((k==='look'||k==='name')&&p.value.type==='ObjectExpression'&&/\b(label|title)\b/.test(S(p.value)))))continue;if(drowned&&k==='say')continue;
      if(p.key.type==='Literal'&&p.computed===false&&0)continue;
      const v=p.value;
      if(k==='say'){walk(v,d,out,sp,1);continue;}
      if(k==='shrug'){walk(v,d,out,sp+' (when asked something they don\'t know)',1);continue;}
      if(k==='label'){walk(v,d,out,roll?'ROLL':'CHOICE',1);continue;}
      if(k==='none'){walk(v,d,out,'NARRATION (nothing noticed)',1);continue;}
      if(k==='name'&&!isT(v)||k==='look'){walk(v,d,out,'NARRATION');continue;}
      if(k==='tiers'){out.push(pad+'<you notice more, the higher you roll>');walk(v,d+1,out,'NARRATION',0);continue;}
      if(k==='about'&&v.type==='ObjectExpression'){out.push(pad+'--- WHEN ASKED ABOUT:');for(const a of v.properties){if(!a.key){walk(a.argument||a,d+1,out,sp);continue;}out.push(`${pad}  (${nk(a)})`);walk(a.value,d+2,out,sp,isT(a.value));}continue;}
      if(k==='travel'){walk(v,d,out,'TRAVEL SCREEN',1);continue;}
      const a=[];const deep=['then','pass','fail','win','lose','menu','else','talk'].includes(k);
      if(isT(v)){if(words(raw(v))||(heart&&0))text(v,k.toUpperCase(),d,a);if(a.length)out.push(...a);continue;}
      walk(v,d+1,a,deep?sp:(v.type==='ArrayExpression'&&v.elements.some(e=>e&&isT(e)))?`${k.toUpperCase()}`:sp);
      if(a.length){if(k!=='then'&&k!=='talk'&&k!=='menu')out.push(`${pad}(${k})`);out.push(...a);}
    }return;}
  kids(n).forEach(k=>walk(k,d,out,who,inText&&!['ArrowFunctionExpression','CallExpression'].includes(k.type)?inText:(k.type==='ArrowFunctionExpression'?inText:0)));
}
// ---- units
const units=[];const fnBody=ast.body[0].type==='ExpressionStatement'||1?(function find(n){if((n.type==='ArrowFunctionExpression'||n.type==='FunctionExpression')&&n.body.type==='BlockStatement')return n.body.body;for(const k of kids(n)){const r=find(k);if(r)return r;}return null;})(ast):null;
const isNpc=n=>n.type==='ObjectExpression'&&prop(n,'id')&&prop(n,'map')&&prop(n,'name')&&isT(prop(n,'id').value);
const add=(n,head,where,who)=>{const out=[];walk(n,0,out,who||'TEXT');if(out.some(l=>/\[[LH]\d+\]/.test(l)))units.push({start:n.start,line:line(n),head,where,out});};
function split(n,name){
  if(isNpc(n)){const i=raw(prop(n,'id').value),m=prop(n,'map').value;add(n,`PERSON: ${raw(prop(n,'name').value)}`,isT(m)?raw(m):W.who[i],raw(prop(n,'name').value).toUpperCase());return;}
  if(!/\b(say|label|text|shrug)\b|['`]/.test(S(n)))return;
  const hasNpc=(function f(x){return isNpc(x)||kids(x).some(f);})(n);
  if(hasNpc){kids(n).forEach(k=>split(k,name));return;}
  if(n.type==='VariableDeclaration'){n.declarations.forEach(d=>d.init&&split(d.init,S(d.id)));return;}
  if(n.type==='ExpressionStatement')return split(n.expression,name);
  if(n.type==='AssignmentExpression'){const l=S(n.left);const m=/^(?:maps|W\.maps)\.(\w+)$/.exec(l);if(m){add(n.right,`THE PLACE: ${m[1]}`,m[1],'TEXT');return;}return split(n.right,l);}
  if(n.type==='CallExpression'&&/^Object\.assign$/.test(S(n.callee)))return n.arguments.slice(1).forEach(a=>split(a,S(n.arguments[0])));
  if(n.type==='ArrowFunctionExpression'&&n.body.type!=='BlockStatement'&&name&&0)return;
  if(n.type==='ObjectExpression'&&S(n).length>1500||(n.type==='ObjectExpression'&&/uses|maps|items|enem|people|lines|magic|asides|topics|places|quests/.test(name||''))){
    for(const p of n.properties){if(p.type!=='Property'){split(p.argument||p,name);continue;}const k=nk(p),v=p.value;
      if(['people','lines','at','spells','made','rules'].includes(k)&&v.type==='ObjectExpression'){split(v,`${name}.${k}`);continue;}
      if(isT(v)&&!words(raw(v)))continue;
      const base=(name||'');let where=null,head=`${base}: ${k}`,who='TEXT';
      if(/^(maps|W\.maps)$/.test(base)){where=k;head='THE PLACE: '+k;}
      else if(/uses/.test(base)){where=W.use[k]||W.who[k]||null;head='THING YOU CAN LOOK AT: '+k;who='NARRATION';}
      else if(W.who[k]&&!/topics|places|quests|leads|items|enem/.test(base)){where=W.who[k];who=k.toUpperCase();head=`MORE FROM ${k} (${base})`;}
      else if(W.use[k]&&/magic/.test(base)){where=W.use[k];}
      if(isT(v)){const out=[];text(v,who==='TEXT'?k.toUpperCase():who,0,out);units.push({start:v.start,line:line(v),head,where,out});}else add(v,head,where,who);}
    return;}
  add(n,name||'code',null,'TEXT');
}
fnBody.forEach(s=>split(s,null));
const OURS=/^(party|s11|asks|asOf)\b/; // the party's lines belong to their players
if(mode==='extract'){
const want=arg&&arg.toLowerCase(),show=units.filter(u=>!OURS.test(u.head)).filter(u=>!want||u.where===want||u.head.toLowerCase().includes(want));
console.log(show.map(u=>`=== ${u.head}${u.where?`  (at: ${u.where})`:''}\n${u.out.join('\n')}`).join('\n\n'));
}else{
const P=heart?'H':'L',E=JSON.parse(fs.readFileSync(arg,'utf8')),at=new Map();
(function all(n){if(isT(n))at.set(P+n.start,n);kids(n).forEach(all);})(ast);
const split=v=>{const w=[''],x=[];for(let i=0;i<v.length;i++){if(v[i]==='$'&&v[i+1]==='{'){let d=0,s=i+2;for(i++;i<v.length;i++){if(v[i]==='{')d++;if(v[i]==='}'&&!--d)break;}x.push(v.slice(s,i));w.push('');}else w[w.length-1]+=v[i];}return[w,x];};
const norm=s=>s.replace(/\\(['`"])/g,'$1').replace(/["'`\s]/g,'');
const spots=[],bad=[];let n=0;
for(const[k,v]of Object.entries(E)){if(k[0]!==P)continue;const N=at.get(k);if(!N){bad.push([k,'no such line']);continue;}
  if(N.type==='TemplateLiteral'){const[w,x]=split(v);const o=N.expressions.map(e=>src.slice(e.start,e.end));
    if(x.length!==o.length){bad.push([k,'${} count',v]);continue;}
    if(x.some((e,i)=>norm(e)!==norm(o[i]))){const same=x.every(e=>o.some(q=>norm(q)===norm(e)));const inner=o.some(q=>/['"`]/.test(q));
      if(!same||inner){bad.push([k,same?'${} moved':'${} changed',v,o]);if(!same)continue;}
      if(same&&!inner){spots.push([N.start,N.end,'`'+w.map((q,i)=>q.replace(/\\/g,'\\\\').replace(/`/g,'\\`')+(i<x.length?'${'+o.find(z=>norm(z)===norm(x[i]))+'}':'')).join('')+'`']);n++;}continue;}
    w.forEach((q,i)=>spots.push([N.quasis[i].start,N.quasis[i].end,q.replace(/\\/g,'\\\\').replace(/`/g,'\\`')]));n++;continue;}
  if(v===N.value)continue;spots.push([N.start,N.end,"'"+v.replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\n/g,' ')+"'"]);n++;}
let s=src;for(const[a,b,t]of spots.sort((x,y)=>y[0]-x[0]))s=s.slice(0,a)+t+s.slice(b);
acorn.parse(s,{ecmaVersion:'latest'});if(bad.length)process.exitCode=1;else fs.writeFileSync(file,s);console.log(n,'lines',bad.length,'bad');bad.forEach(b=>console.log(JSON.stringify(b)));
}
