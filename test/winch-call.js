// The pilot's winch button is all the word an AI rescuer needs: out of the door, down, and whoever is near goes up one after another, the last one with them.  node test/winch-call.js
const fs = require('fs'), R = __dirname + '/../'; console.warn = () => {}; require(R + 'js/math.js'); require(R + 'js/water.js'); globalThis.THREE = require(R + 'vendor/three.min.js');
for (const f of ['sim', 'limp', 'ships', 'rails', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'scout', 'pour', 'harm', 'relief', 'ai', 'rig-ai', 'led']) (0, eval)(fs.readFileSync(R + 'js/storm/' + f + '.js', 'utf8'));
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);let bad = 0; const say = (ok, t, n = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t, n); };
function play(M, W, seed, WET, T0) {
const HI = 14; Dice.seed(seed);const s=new Rescue.Sim(W,{mission:M,hold:true,swimmers:1}),d=s.swimmer,m=new Mate(0);m.led=true;const OUT=Rescue.OUT;
for(let i=0;i<60;i++)s.step({pilot:{x:0,y:0,yaw:0,up:0},winch:0,crew:[]});
const all=s.people.filter(p=>(WET?p.state==='water':p.state==='deck')&&!p.hurt&&!p.snag),near=p=>all.filter(q=>q.f.c.distanceTo(p.f.c)<14).length;const c0=all.sort((a,b)=>near(b)-near(a))[0];
const T=c0.g,l0=T?T.local(c0.f.c,V()).clone():null;let press=0,was='',n0=s.saved,said=null;const log=x=>console.log(s.t.toFixed(1).padStart(6),x);const L=[];let dogs=0,slump=0,stood=0,tired=9;
const spot=()=>{if(!T){const q=all.filter(q=>q.state==='water');const a=d.mode==='free'||d.mode==='off'&&d.wet>.2?d.f.c:(q[0]||c0).f.c;return V(a.x,s.sea.at(a.x,a.z,s.t,{}).h,a.z)}const w=T.world(l0.x,l0.y-1,l0.z,V());return w};
for(let i=0;i<60*T0;i++){const h=s.heli,p=spot(),c=Math.cos(s.yaw),n=Math.sin(s.yaw),off=2.9;h.pos.x+=(p.x-off*c-h.pos.x)*.03;h.pos.z+=(p.z+off*n-h.pos.z)*.03;h.pos.y+=(p.y+HI-h.pos.y)*.05;h.v.set(0,0,0);s.alt=h.pos.y;if(s.holdAt)s.holdAt.copy(h.pos);
 // the pilot's thumb
 if(s.hung||s.carry&&s.latched)press=-1;else if(['sill'].includes(d.mode)&&m.order&&m.order.kind==='back'&&all.some(q=>OUT[q.state]))press=1;else if(d.mode==='sill')press=all.some(q=>OUT[q.state])?1:0;else if(d.mode==='free'){const g=s.hoistNow.y-(d.f.hip.y+.3);press=s.L<g+.4?1:s.L>g+1.6?-1:0}else if(d.mode==='off'||d.mode==='skid'){const g=s.hoistNow.y-(d.g?d.f.hip.y:s.sea.at(d.f.c.x,d.f.c.z,s.t,{}).h)+.6;press=d.own.skidUp&&d.mode==='skid'?0:m.last&&m.last!=='said'?0:(all.some(q=>OUT[q.state]&&q.f.c.distanceTo(d.f.c)<26)||!d.g&&s.L<g)?(s.L<g?1:0):-1}else press=0;
 m.call=press>.3;const o=s.as(d,()=>m.swimmer(s));s.step({pilot:{x:0,y:0,yaw:0,up:0},winch:press,crew:[{swim:{x:o.x||0,y:o.y||0},grab:o.grab,clip:o.clip,clipHold:o.clipHold,handL:o.hold||o.handL,handR:o.hold||o.handR,up:o.up,float:o.float}]});s.events.length=0;tired=Math.min(tired,d.own.grip);
 if(m.note&&m.note!==said){said=m.note;L.push(said.text)}const st=d.mode+(d.g?' deck':'')+(d.down>0?' DOWN':'')+(s.carry?' with '+s.carry.name+(s.latched?' clipped':''):'')+(s.tow?' tow '+s.tow.name+(s.tow.strop>=1?' strop':''):'')+(s.hung?' | hung '+s.hung.name:'')+' | aboard '+s.aboard;if(st!==was){was=st;}
 if(s.hung&&s.hung.g){stood++;if(!s.hung.dog&&s.hung.f.up.y<.75)slump++}if(d.mode==='sill'&&!all.some(q=>OUT[q.state]||q.state==='boarding')&&i>600)break}
return { near: near(c0), saved: s.saved - n0, t: s.t, mode: d.mode, stood, slump, said: L, grip: tired, lost: s.people.filter(p => p.state === 'lost').length };
}
{ const r = play('tanker', 'squall', 4, 0, 75); say(r.saved >= Math.min(4, r.near), 'on a deck: everybody near is up, without one order', `${r.saved} of ${r.near} in ${r.t.toFixed(0)} s`); say(r.said.filter(t => t === 'Take them up').length >= 2 && r.said.at(-1) === 'Bring us up' || r.said.includes('Bring us up'), 'one at a time, and the last together with the rescuer', r.said.join(', ')); say(r.stood > 20 && r.slump < r.stood * .1, 'whoever is on the hook stands until it lifts them', `${r.slump} of ${r.stood} frames off their feet`); }
{ const r = play('trawler', 'storm', 6, 1, 150); say(r.saved >= r.near - 1, 'in the water too', `${r.saved} of ${r.near} in ${r.t.toFixed(0)} s, least grip ${r.grip.toFixed(2)}`); }
process.exit(bad ? 1 : 0);
