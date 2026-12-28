// node calls.js root : draw calls and triangles for one frame of each sea mission, split into the map of what stands in the water and the rest
const {chromium}=require('playwright');const root=process.argv[2];
(async()=>{const b=await chromium.launch({args:require(__dirname+'/flags.js')});
for(const [m,wx] of [['tanker','storm'],['trawler','storm'],['rig','storm'],['flood','storm']]){const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(o=>localStorage.setItem('rescue-crew.opt',JSON.stringify(o)),{weather:wx,time:'day',mission:m,hold:true,music:'off',sound:false});await p.goto('file://'+root+'/index.html');await p.waitForFunction('globalThis.__game');
const r=await p.evaluate(()=>{globalThis.requestAnimationFrame=()=>0;const G=__game;G.start();for(let i=0;i<120;i++)G.advance(1/60);const I=G.info;I.autoReset=false;I.reset();G.render();const all={c:I.render.calls,t:I.render.triangles};
 let ms=0;for(let k=0;k<3;k++){const t0=performance.now();for(let i=0;i<20;i++){G.advance(1/60);G.render();}ms=(performance.now()-t0)/20;}return {calls:all.c,tris:all.t,ms:+ms.toFixed(1)}});
console.log(m,wx,JSON.stringify(r));await p.close()}await b.close()})();
