const N=+(process.env.N||12),DK=!!process.env.DK,EYE=JSON.parse(process.env.EYE||'[-60,62,40]'),AT=JSON.parse(process.env.AT||'[4,46,-8]'),STEP=+(process.env.STEP||35);
await p.evaluate(DK=>{pin=V3(70,75,70);go(60);const s=S(),R=s.rig;if(DK){R.bays.dk.hp=.001;go(60*30)}R.bays.cr.hp=.1;globalThis.T0=s.t;R.fall.log=[]},DK);
let k=0;for(;k<200;k++){const st=await p.evaluate(()=>{const f=S().rig.fall;for(let i=0;i<30&&!f.crane.down;i++)go(1);return [S().t-T0,S().rig.bays.cr.lean,f.crane.k,!!f.crane.down]});if(st[3]){console.log('down at',st.join());break}if(st[2]>.5&&!globalThis.sw){globalThis.sw=1;await shot('c0',EYE,AT,60)}}
for(let n=1;n<N;n++){const i=await p.evaluate(()=>[S().t-S().rig.fall.crane.down,S().rig.bays.cr.fell].map(v=>+(+v).toFixed(1)).join());console.log(n,i);await shot('c'+n,EYE,AT,60);await p.evaluate(s=>go(s),STEP*(n===4?6:1))}
console.log(await p.evaluate(()=>JSON.stringify(S().rig.fall.log.slice(0,40),(k,v)=>typeof v==='number'?+v.toFixed(1):v)));
