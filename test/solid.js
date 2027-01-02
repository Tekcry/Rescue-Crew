// The solid-thing declaration (js/solid.js) against the flood town's own buildings: for every deck of the town, the way out for a ball and the height to stand at
// must be the SAME NUMBERS as class Roof gives (js/storm/town.js), over a sweep of points and ball sizes. Then one house written out by hand, and the clipping parts and view lines.
// node test/solid.js
const fs=require('fs'),D=require('path').join(__dirname,'..')+'/';console.warn=()=>{};require(D+'js/math.js');require(D+'js/water.js');globalThis.THREE=require(D+'vendor/three.min.js');for(const f of ['sim','limp','ships', 'rails','seats','wash','rig','wreck','collapse','town','rib','pour','harm','relief','ai','rig-ai'])(0,eval)(fs.readFileSync(D+'js/storm/'+f+'.js','utf8'));
(0,eval)(fs.readFileSync(D+'js/solid.js','utf8'));
const {Sim}=Rescue,V=THREE.Vector3;let bad=0;const say=(ok,t)=>{console.log(ok?'ok  ':'FAIL',t);if(!ok)bad++};
Dice.seed(3);const s=new Sim('storm',{mission:'flood',hold:true}),decks=s.town.decks,p=new V(),n1=new V(),n2=new V();
// the same sweep for the game's own Roof and for a declaration: every point of a grid over the thing and a margin round it, three ball sizes. Counts the points where any number differs.
const R=[.05,.2,.35],seq=(a,b,st)=>{const o=[];for(let v=a;v<=b+1e-9;v+=st)o.push(v);return o};
function sweep(d,T,caved){
  const was=d.cavedIn;d.cavedIn=caved;let x0=-d.hw,x1=d.hw,y0=-d.deep,y1=d.tall,z0=-d.half,z1=d.half;for(const b of d.solid){x0=Math.min(x0,b.x0);x1=Math.max(x1,b.x1);y0=Math.min(y0,b.y0);y1=Math.max(y1,b.y1);z0=Math.min(z0,b.z0);z1=Math.max(z1,b.z1)}
  // a coarse grid over all of it, and a fine one across every face of every box and the eaves (where the answers change)
  const cut=(lo,hi,l,st)=>{const o=new Set(seq(lo-.6,hi+.6,st));for(const e of l)for(const k of [-.36,-.2,-.05,-.01,0,.01,.05,.2,.36])o.add(e+k);return [...o]};
  const xs=cut(x0,x1,[-d.hw,d.hw,0,...d.solid.flatMap(b=>[b.x0,b.x1])],Math.max(.31,(x1-x0)/14)),ys=cut(y0,y1,[0,-.02,-Math.min(1.1,d.deep*.5),...d.solid.flatMap(b=>[b.y0,b.y1,b.y1-.9])],Math.max(.23,(y1-y0)/14)),zs=cut(z0,z1,[-d.half,d.half,...d.solid.flatMap(b=>[b.z0,b.z1])],Math.max(.37,(z1-z0)/14));
  let pts=0,hits=0,out=0,floor=0,stand=0;
  for(const x of xs)for(const y of ys)for(const z of zs){p.set(x,y,z);
    const f1=d.floor(x,y,z),f2=Solid.floor(T,x,y,z,{caved});if(f1!==f2)floor++;if(f1>-50)stand++;
    for(const r of R){n1.set(9,9,9);n2.set(9,9,9);const a=d.out(p,r,n1,true,d.close(p,3)),b=Solid.out(T,p,r,n2,{caved});pts++;if(a)hits++;if(a!==b||n1.x!==n2.x||n1.y!==n2.y||n1.z!==n2.z)out++}}
  d.cavedIn=was;return {pts,hits,out,floor,stand};
}
let P=0,H=0,O=0,F=0,St=0;const worst=[];
for(const d of decks){const T=Solid.fromDeck(d),a=sweep(d,T,0);P+=a.pts;H+=a.hits;O+=a.out;F+=a.floor;St+=a.stand;if(a.out||a.floor)worst.push(d.id+' out '+a.out+' floor '+a.floor);
  const r=Solid.reach(T);if(r.tall!==d.tall||r.span!==d.span)worst.push(d.id+' tall '+r.tall+'/'+d.tall+' span '+r.span+'/'+d.span)}
say(decks.length>=50&&H>10000&&St>1000,`${decks.length} decks of the flood town swept: ${P} ball tests (${H} inside something), ${St} points with a floor`);
say(O===0,`way out and its direction the same as Roof.out at every one: ${O} differ`);
say(F===0,`height to stand at the same as Roof.floor at every point: ${F} differ`);
say(!worst.length,'tall and span the same as the Roof\'s own'+(worst.length?': '+worst.slice(0,6).join('; '):''));
// a roof that has caved in (harm.js sets cavedIn): the hollow is the same too
{let o=0,f=0,k=0;for(const id of ['w2','w1','church',s.town.by.flats?'flats':'school']){const d=s.town.by[id],a=sweep(d,Solid.fromDeck(d),1.4);o+=a.out;f+=a.floor;k+=a.pts}say(o===0&&f===0&&k>1000,`caved in 1.4 m (w2, w1, church, flats): ${k} ball tests, ${o} ways out and ${f} floors differ`)}
// one house written out by hand, as a new thing would be declared: house w8 of the town (w2 has a verandah now)
{const d=s.town.by.w8,T=Solid.building('w8',{hw:4.6,half:6.5,deep:1.1+2+.6,pitch:.42,on:[Solid.box('chimney',-1.6-.45,-1.6+.45,0,2.9,2.5-.45,2.5+.45),Solid.box('riser',4.26,4.34,-.4,1.7,-6.54,-6.46,{under:true})/* the post its power line comes in on */]}),a=sweep(d,T,0);
  say(a.out===0&&a.floor===0&&a.pts>3000,`house w8 declared by hand: ${a.pts} ball tests, ${a.out} ways out and ${a.floor} floors differ from the game's`);
  const p2=new V(-1.6,3.2,2.5);say(Solid.floor(T,-1.6,3.2,2.5)===2.9&&Solid.floor(T,0,3,0)===4.6*.42&&Solid.floor(T,9,0,0)===-99,`        stand on the chimney at 2.9, on the ridge at ${Solid.floor(T,0,3,0).toFixed(3)}, nothing beside the house`);
  // the clipping tool's parts, placed where the house stands
  const C=Solid.clip(T,{pos:d.pos,q:d.q}),nums=C.flatMap(c=>c.boxes.flatMap(b=>[...b.c,...b.h,...b.lo,...b.hi,...b.u.flat()]));
  say(C.length===4&&C[1].boxes.length===2&&nums.every(Number.isFinite)&&C.every(c=>c.fixed&&Array.isArray(c.hull)),`        clipping parts: ${C.map(c=>c.name+' ('+c.boxes.length+')').join(', ')}, every number finite`);
  // the chimney's part is where the game puts the chimney, and the two roof slabs' top faces lie on the slopes
  const w=d.world(-1.6,1.45,2.5,new V()),c=C[2].boxes[0].c,far=Math.hypot(c[0]-w.x,c[1]-w.y,c[2]-w.z);let off=0;
  for(const b of C[1].boxes)for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const q=[0,1,2].map(k=>b.c[k]+b.u[0][k]*b.h[0]*i+b.u[1][k]*b.h[1]+b.u[2][k]*b.h[2]*j),l=d.local(new V(...q),new V());off=Math.max(off,Math.abs(l.y-d.level(l.x)),Math.abs(l.x)-d.hw,Math.abs(l.z)-d.half)}
  say(far<1e-9&&off<1e-9,`        chimney part ${(far*100).toFixed(4)} cm from the game's chimney; roof slab corners ${(off*100).toFixed(4)} cm off the slopes`);
  const W=Solid.wires(T,{pos:d.pos,q:d.q});say(W.length===4&&W.map(w=>w.is).join()==='blocks,stand,stand,stand'&&W.every(w=>w.seg.length%6===0&&w.seg.length>=54&&w.seg.every(Number.isFinite)),`        view lines: ${W.map(w=>w.name+' '+w.is+' '+w.seg.length/6).join(', ')}`);
  const pole=Solid.wires(Solid.fromDeck(decks.find(d=>d.id==='pole0')));say(pole.every(w=>w.is!=='stand')&&pole.some(w=>w.is==='air'),`        a pole: ${pole.map(w=>w.is).join(', ')} (nothing to stand on, wires stop the helicopter only)`)}
// a round thing has no thing to be proven on yet: only that it pushes out sideways and up, and can be stood on
{const T=Solid.thing('mast',[Solid.cyl('mast',2,3,.5,0,4)]),n=new V(),a=Solid.out(T,new V(2.6,2,3),.2,n),b=Solid.out(T,new V(2.1,4.1,3),.2,n.clone());say(Math.abs(a-.1)<1e-12&&n.x===1&&Math.abs(b-.1)<1e-12&&Solid.floor(T,2.2,4,3)===4&&Solid.out(T,new V(3,2,3),.2,n)===0,'a round post: out sideways, out upwards, stood on, clear when away')}
console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
