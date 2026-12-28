await p.evaluate(()=>{Crew.join('pad0',Object.keys(Crew.roles)[0]);__game.start();globalThis.B=(k,v)=>{P[0].buttons[k]={value:v,pressed:v>.5}};globalThis.hold=(n)=>{for(let i=0;i<n;i++){__game.controls();__game.advance(1/60);if(i%4===0)__game.render()}};globalThis.D=()=>S().crew[0];globalThis.A=()=>__game.stage.aim[0];for(const c of S().crew)c.nohat=false;const s=S();s.ship.dogs=s.ship.bleed=s.st.hatch.tube=1;s.st.hatch.k=s.st.hatch.to=1;for(const h of s.st.hatches)if(h.id==='lab'||h.id==='hab'){h.k=h.to=1}s.st.p.fill(1);for(const h of s.st.holes)h.open=false;s.st.sort();s.jobs.length=0;s.faults.length=0;s.st.life=true;s.st.torn=[false,false,false];for(const q of s.people)q.gone=true;s.crates.length=0;s.put(s.crew[1],V(-3,-.2,-.6),V(-1,0,0))});await p.waitForTimeout(1200);
const E='-Math.PI/2';await p.evaluate(()=>{S().put(D(),V(12,-.1,-.3),V(1,0,0));D().z.v.set(.2,0,-.5);A().yaw=-Math.PI/2+.8;A().pitch=-.2;hold(50)});await shot('c1');await p.evaluate(()=>hold(40));await shot('c2');
await p.evaluate(()=>{S().put(D(),V(9,-.1,-.75),V(1,0,0));A().yaw=-Math.PI/2+.45;A().pitch=-.25;B(6,1);hold(24)});await shot('c3');await p.evaluate(()=>{hold(16)});await shot('c4');
await p.evaluate(()=>{B(6,0);S().put(D(),V(-3.9,-.05,-.1),V(-1,0,0));A().yaw=Math.PI/2;A().pitch=-.1;D().z.v.set(-.7,0,0);hold(60)});await shot('c5');await p.evaluate(()=>{hold(60)});await shot('c6');
await p.evaluate(()=>{A().pitch=-1.25;hold(30)});await shot('c7');
await p.evaluate(()=>{S().put(D(),V(-1.5,-.1,.4),V(0,0,1));A().yaw=Math.PI;A().pitch=-.15;B(6,1);B(7,1);hold(60)});await shot('c8');
await p.evaluate(()=>{B(6,0);B(7,0);S().put(D(),V(8,.1,3.05),V(1,0,0));A().yaw=-.3;A().pitch=-.1;B(6,1);B(7,1);hold(50)});await shot('c9');
// a pull along the low rail in the Habitat: the hand that pulls stays in the picture
await p.evaluate(()=>{B(6,0);B(7,0);S().put(D(),V(18.9,-.3,.5),V(1,0,0));A().yaw=-Math.PI/2;A().pitch=0;hold(20);B(6,1);hold(22)});await shot('c10');await p.evaluate(()=>{hold(20)});await shot('c11');
// outside: no hook on, then one (the two marks at lower left)
await p.evaluate(()=>{B(6,0);B(7,0);S().st.hatches[0].k=S().st.hatches[0].to=1;S().st.sort();S().put(D(),V(6,.1,2.95),V(1,0,0));A().yaw=-Math.PI/2;A().pitch=-.1;B(6,1);B(7,1);hold(60)});await shot('c12');
await p.evaluate(()=>{B(2,1);hold(3);B(2,0);hold(40)});await shot('c13');
// the reel by the outer door, then adrift on the long line, then winding in
await p.evaluate(()=>{B(2,1);hold(3);B(2,0);hold(10);B(6,0);B(7,0);const s=S();while(s.unhook(D())){}for(const h of s.st.hatches){h.k=h.to=1}s.st.sort();s.put(D(),V(2.1,.5,4.9),V(-1,0,0));A().yaw=Math.PI/2;A().pitch=.35;hold(50)});await shot('c14');
await p.evaluate(()=>{S().takeLine(D());D().z.v.set(1,.12,.1);A().pitch=0;hold(420)});await shot('c15');
await p.evaluate(()=>{B(3,1);hold(200)});await shot('c16');
// adrift with nothing on, and the partner coming out for them
await p.evaluate(()=>{B(3,0);hold(5);const s=S(),m=s.crew[1],d=D();while(s.unhook(d)){}if(d.line){d.line.on=false;s.lines.splice(s.lines.indexOf(d.line),1);d.line=null;s.pts=null}m.buddy.led=true;s.put(m,V(Space.LX,0,5.6),V(0,0,1));s.put(d,V(7,.1,2.95),V(0,0,1));d.z.v.set(0,.03,.3);A().yaw=Math.PI;A().pitch=0;hold(300)});await shot('c17');
await p.evaluate(()=>{let i=0;for(;i<60*130&&D().z.by!==S().crew[1];i+=20)hold(20);globalThis.__t=i});await shot('c18');await p.evaluate(()=>{let i=0;for(;i<60*90&&(D().z.by||D().z.gap>1);i+=20)hold(20);hold(40)});await shot('c19');
console.log('caught after', await p.evaluate(()=>[__t/60, !!D().z.by, D().z.held, D().own.mode, D().z.c.toArray().map(v=>+v.toFixed(1))]));
