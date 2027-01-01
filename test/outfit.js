// The outfit table (js/outfit.js) against the game's own figures: for every person the game can draw today, what Outfit.build makes from the table
// must be what class Figure makes (js/storm/art.js): the same pieces in the same order, the same shapes, sizes, places, colours and materials. No browser.
// node test/outfit.js            VERBOSE=1 lists every kit name met
const fs=require('fs'),D=require('path').join(__dirname,'..')+'/';console.warn=()=>{};globalThis.THREE=require(D+'vendor/three.min.js');const T=THREE;
// the game's own scripts, in the order index.html has them: sums, the four rescues' sims and their drawing code. No screens, no sound, no stages.
const want=/^js\/(hand|vest|jacket|strop|math|fin|water|scenery|storm\/(sim|limp|ships|wash|rig|wreck|collapse|town|rib|pour|seats|harm|relief|art|ai|rig-ai)|fire\/(tower|wood|ruin|wet|reel|sim|bar|burn|rack|rope|flee|basket|medic|ai|art)|space\/(shipart|station|move|climb|lanyard|limbs|ship|sim|rescue|tool|faults|perils|leave|ai|hazard|sky|art)|dead\/(hulk|power|sim|ai))\.js$/;
const list=fs.readFileSync(D+'index.html','utf8').match(/src="[^"?]*/g).map(s=>s.slice(5)).filter(f=>want.test(f));
globalThis.Path2D=globalThis.Path2D||class{constructor(){return new Proxy(this,{get:(o,k)=>k in o?o[k]:()=>{}})}}; // the space art draws its panels with it at load: not needed to build a figure
for(const f of list){try{(0,eval)(fs.readFileSync(D+f,'utf8'))}catch(e){console.log('could not load',f,e.message.split('\n')[0])}}
(0,eval)(fs.readFileSync(D+'js/outfit.js','utf8'));const MERGE=globalThis.Scenery;globalThis.Scenery=undefined; // first without the merging js/scenery.js does, so that every piece is compared on its own; with it at the end
let bad=0;const say=(ok,t)=>{console.log(ok?'ok  ':'FAIL',t);if(!ok)bad++},{Figure,LOOK}=Art;
// ---- one figure against another: the first difference, or '' ----
const near=(a,b,e=1e-6)=>Math.abs(a-b)<=e,arr=(a,b,e)=>a.length===b.length&&a.every((v,i)=>near(v,b[i],e));
function matDiff(a,b){if(a===b)return '';if(a.type!==b.type)return 'material '+a.type+'/'+b.type;if(a.isShaderMaterial)return 'two shader materials';
  for(const k of ['transparent','opacity','side','depthWrite','depthTest','visible'])if(a[k]!==b[k])return 'material '+k+' '+a[k]+'/'+b[k];if(a.color.getHex()!==b.color.getHex())return 'colour '+a.color.getHexString()+'/'+b.color.getHexString();if((a.gradientMap||null)!==(b.gradientMap||null))return 'shading steps';return ''}
function diff(a,b,path='figure'){
  if(a.type!==b.type)return path+': '+a.type+'/'+b.type;
  for(const k of ['visible','castShadow','receiveShadow','matrixAutoUpdate','frustumCulled'])if(a[k]!==b[k])return path+': '+k+' '+a[k]+'/'+b[k];
  if(!!a.userData.keep!==!!b.userData.keep)return path+': kept apart '+!!a.userData.keep+'/'+!!b.userData.keep;
  if(!arr(a.position.toArray(),b.position.toArray(),1e-9))return path+': place '+a.position.toArray().map(v=>v.toFixed(4))+' / '+b.position.toArray().map(v=>v.toFixed(4));
  if(!arr(a.quaternion.toArray(),b.quaternion.toArray(),1e-9))return path+': turned';if(!arr(a.scale.toArray(),b.scale.toArray(),1e-9))return path+': stretch';if(!arr(a.matrix.elements,b.matrix.elements,1e-9))return path+': matrix';
  if(a.isMesh){const g=a.geometry,h=b.geometry;if(g.type!==h.type)return path+': shape '+g.type+'/'+h.type;const p=g.attributes.position.array,q=h.attributes.position.array;if(p.length!==q.length)return path+': '+g.type+' has '+p.length/3+'/'+q.length/3+' corners';
    let w=0;for(let i=0;i<p.length;i++)w=Math.max(w,Math.abs(p[i]-q[i]));if(w>2e-6)return path+': '+g.type+' differs by '+(w*1000).toFixed(4)+' mm';if((g.index?g.index.count:0)!==(h.index?h.index.count:0))return path+': faces';
    const m=matDiff(a.material,b.material);if(m)return path+': '+m}
  if(a.children.length!==b.children.length)return path+': '+a.children.length+'/'+b.children.length+' pieces under it';
  for(let i=0;i<a.children.length;i++){const r=diff(a.children[i],b.children[i],path+'>'+i);if(r)return r}return ''}
// where a piece is in its figure, to see that both figures keep hold of the same ones
const where=(g,m)=>{if(!m)return 'none';const o=[];for(let q=m;q&&q!==g;q=q.parent)o.push(q.parent?q.parent.children.indexOf(q):-1);return o.reverse().join('>')};
const legOf=(l,d)=>l?[Object.keys(d.p).find(k=>d.p[k]===l[0]),...l.slice(1)]:null;
const holds=(f,d)=>JSON.stringify([f.tilt||null,(f.knees||[]).map(([m,...q])=>[where(f.g,m),...q.map(p=>Object.keys(d.p).find(k=>d.p[k]===p))]),(f.fins||[]).map(q=>q.map(m=>where(f.g,m))),where(f.g,f.torso),where(f.g,f.head),f.bones.map(([m,p,q,l])=>[where(f.g,m),Object.keys(d.p).find(k=>d.p[k]===p),Object.keys(d.p).find(k=>d.p[k]===q),legOf(l,d)]),f.ends.map(([m,p,q,foot,l])=>[where(f.g,m),Object.keys(d.p).find(k=>d.p[k]===p),Object.keys(d.p).find(k=>d.p[k]===q),foot,legOf(l,d)]),
  (f.spare||[]).map(m=>where(f.g,m)),where(f.g,f.pistol),where(f.g,f.inHand),f.eyes.map(e=>[where(f.g,e),where(f.g,e.pupil)]),(f.brows||[]).map(m=>where(f.g,m)),where(f.g,f.mouth),(f.ears||[]).map(m=>where(f.g,m)),where(f.g,f.tail)]);
function one(d){const a=new Figure(d),b=Outfit.build(d);let r=diff(a.g,b.g);if(!r&&holds(a,d)!==holds(b,d))r='the two keep hold of different pieces';return {r,a,b,n:(()=>{let n=0;a.g.traverse(m=>{if(m.isMesh&&m.material!==Art.lineMat)n++});return n})()}}
// ---- 1. the table's people are the game's: every look the game has, with the same colours ----
{const miss=Object.keys(LOOK).filter(k=>!Outfit.PEOPLE[k]),extra=Object.keys(Outfit.PEOPLE).filter(k=>!LOOK[k]),off=[];
  for(const k in LOOK){const L=LOOK[k],P=Outfit.PEOPLE[k];if(!P)continue;for(const c of ['suit','leg','skin','glove','boot','band','hat','hair'])if((L[c]??null)!==(P[c]??null)&&!(c==='hair'&&!HAIR(P))&&!(c==='hat'&&!HAT(P))&&!(c==='band'&&P.kit!=='pressure'&&L.band===P.band))off.push(k+'.'+c);
    const kit=L.fire?'turnout':L.space===2?'pressure':L.space?'station':k==='dog'?'dog':L.vest?'survivor':null;if(kit?P.kit!==kit:!['rescue','civilian'].includes(P.kit))off.push(k+'.kit')}
  function HAIR(P){return (Outfit.HATS[P.head]||{rows:[]}).rows.some(r=>r[2]==='hair')}function HAT(P){return (Outfit.HATS[P.head]||{rows:[]}).rows.some(r=>r[2]==='hat')}
  say(!miss.length&&!extra.length&&!off.length,`${Object.keys(LOOK).length} looks in the game, ${Object.keys(Outfit.PEOPLE).length} people in the table: ${miss.length} missing, ${extra.length} not in the game, ${off.length} colours or kits differ ${[...miss,...extra,...off].slice(0,8).join(' ')}`)}
// ---- 2. every look, in every state the game can ask for ----
const HUM={arm:[.27,.27],leg:[.36,.36]},D1=(look,o)=>new Rescue._.Doll({name:'t',look,...o}).D,NEW=D1('skipper'),DOG=D1('dog'),V=(x,y,z)=>new T.Vector3(x,y,z);
function doll(look,o){const S=o.S||1,p={};let i=0;for(const n of ['hd','nk','sL','sR','hL','hR','eL','eR','aL','aR','kL','kR','fL','fR'])p[n]={x:.1*i++,y:1+.07*i,z:.03*i};
  return {S,D:o.dog?DOG:o.old?HUM:NEW,look,dog:!!o.dog,dry:o.dry,own:o.own||null,hurt:o.hurt,nohat:o.nohat,axe:o.axe,state:'idle',seed:0,warm:1,life:1,wet:0,effort:0,p,f:{hip:V(0,1,0),c:V(0,1.3,0),up:V(0,1,0),right:V(1,0,0),fwd:V(0,0,-1),v:V(),w:V()}}}
const STATES=[];for(const own of [null,{},{strops:2}])for(const dry of [0,1])for(const hurt of [0,1])for(const nohat of [0,1])for(const axe of [0,1])for(const S of [1,1.2])for(const old of [0,1])STATES.push({own,dry,hurt,nohat,axe,S,old}); // old: the skeleton fire and space are still on; otherwise the approved body
{let n=0,pieces=0;const fails=[],kits={};
  for(const look in LOOK)for(const o of look==='dog'?STATES.filter(s=>!s.own&&!s.nohat&&!s.axe&&!s.old).map(s=>({...s,dog:1})):STATES){const d=doll(look,o),x=one(d);n++;pieces+=x.n;kits[x.b.wear.name]=(kits[x.b.wear.name]||0)+1;if(x.r)fails.push(look+' '+JSON.stringify(o)+': '+x.r)}
  say(!fails.length&&n>5000,`${n} figures (every look x player or not, swimmer's gear, dry, hurt, helmet off, axe, two sizes, both bodies): ${pieces} pieces compared, ${fails.length} figures differ${fails.length?'\n     '+fails.slice(0,6).join('\n     '):''}`);
  if(process.env.VERBOSE)console.log('     kits:',Object.entries(kits).map(([k,v])=>k+' '+v).join('; '))}
// ---- 3. the people of every rescue, as its own sim makes them, and moved as the game moves them ----
{const sims=[],mk=(name,f)=>{try{sims.push([name,f()])}catch(e){say(false,name+': the rescue could not be made here: '+e.message.split('\n')[0])}};
  for(const m of Object.keys(Rescue.MISSIONS))mk(m,()=>{Dice.seed(3);const s=new Rescue.Sim('storm',{mission:m,hold:true});for(let i=0;i<3;i++)s.newSwimmer&&s.swimmers.length<3&&s.newSwimmer(false);return s});
  mk('fire',()=>{Dice.seed(3);return new Fire.FireSim('storm',{crew:['truck','firefighter','firefighter','firefighter']})});mk('space',()=>{Dice.seed(3);return new Space.SpaceSim('storm',{crew:[1,2,3,4]})});mk('dead',()=>{Dice.seed(3);return new Space.Dead.DeadSim('storm',{crew:[1,2,3,4]})});
  for(const [name,s] of sims){const dolls=s.dolls||[...(s.crew||[]),...(s.people||[])],fails=[],kits={};let moved=0;
    for(const d of dolls){if(!LOOK[d.look]){fails.push((d.name||'?')+': no look '+d.look);continue}const x=one(d);kits[x.b.wear.name]=(kits[x.b.wear.name]||0)+1;if(x.r){fails.push((d.name||d.look)+': '+x.r);continue}
      try{Object.setPrototypeOf(x.b,Figure.prototype);x.a.update(1,null,1/60);x.b.update(1,null,1/60);const r=diff(x.a.g,x.b.g);if(r)fails.push((d.name||d.look)+' after a frame: '+r);else moved++}catch(e){fails.push((d.name||d.look)+' update: '+e.message.split('\n')[0])}}
    say(dolls.length>0&&!fails.length,`${name.padEnd(8)} ${dolls.length} people built and ${moved} moved one frame, ${fails.length} differ: ${Object.entries(kits).map(([k,v])=>v+' '+k).join('; ')}${fails.length?'\n     '+fails.slice(0,5).join('\n     '):''}`)}}
// ---- 4. background people (fewer faces) and with the merging the game does (js/scenery.js) ----
{let n=0;const fails=[];for(const k of [1,2])for(const look of ['civ1','civ7','police','skipper','fire1','walker1','swimmer','dog'])for(const old of look==='dog'?[0]:[0,1])Art.lite(()=>{const d=doll(look,{dog:look==='dog',dry:1,S:1.2,old}),x=one(d);n++;if(x.r)fails.push(look+' lite '+k+': '+x.r)},k);
  say(!fails.length,`${n} background figures (fewer faces, two levels): ${fails.length} differ ${fails.slice(0,3).join('; ')}`);
  globalThis.Scenery=MERGE;say(!!MERGE,'js/scenery.js loaded, for its merging');
  if(MERGE){let m=0;const f2=[];for(const look in LOOK)for(const o of [{dry:1},{own:{strops:2}},{},{dry:1,old:1},{own:{strops:2},old:1},{old:1}]){if(look==='dog'&&(o.own||o.old))continue;const d=doll(look,{...o,dog:look==='dog'}),x=one(d);m++;if(x.r)f2.push(look+': '+x.r)}
    say(!f2.length&&m>150,`${m} figures with their fixed pieces merged as the game merges them: ${f2.length} differ ${f2.slice(0,3).join('; ')}`)}}
console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
