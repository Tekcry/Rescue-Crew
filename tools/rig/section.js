const N=+(process.env.N||9),EYE=JSON.parse(process.env.EYE||'[-60,62,40]'),AT=JSON.parse(process.env.AT||'[4,46,-8]'),STEP=+(process.env.STEP||45),B=process.env.B||'dk',PRE=process.env.PRE||'';
await p.evaluate(([B,PRE])=>{pin=V3(...(globalThis.PIN||[70,75,70]));go(60);const s=S(),R=s.rig;for(const k of PRE.split(',').filter(Boolean)){R.bays[k].hp=.001;go(60*25)}R.bays[B].hp=.03;for(let i=0;i<3600&&!R.bays[B].fell;i++)go(1);R.fall.log=[];globalThis.T0=s.t},[B,PRE]);
for(let n=0;n<N;n++){await shot('d'+n,EYE,AT,+(process.env.FOV||60));await p.evaluate(s=>go(s),STEP)}
console.log(await p.evaluate(()=>JSON.stringify(S().rig.fall.log.slice(0,60).map(l=>({...l,t:l.t-T0})),(k,v)=>typeof v==='number'?+v.toFixed(1):v)));
