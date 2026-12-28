await p.evaluate(()=>{pin=V3(-130,45,40);go(60);const R=S().rig;R.bays.qu.hp=.03;for(let i=0;i<3600&&!R.bays.qu.fell;i++)go(1);go(250)});
const E=[[-140,14,38],[-75,12,0]];for(let n=0;n<4;n++){await shot('f'+n,...E,55);await p.evaluate(()=>go(32))}
await p.evaluate(()=>go(110));await shot('f4',[-90,55,45],[-75,0,0],60);await p.evaluate(()=>go(120));await shot('f5',[-90,55,45],[-75,0,0],60);
