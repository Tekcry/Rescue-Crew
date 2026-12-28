const B=process.env.B||'qu';await p.evaluate(B=>{pin=V3(-130,45,40);go(60);const R=S().rig;R.bays[B].hp=.03;for(let i=0;i<3600&&!R.bays[B].fell;i++)go(1);go(210)},B);
const E=[[-150,14,38],[-75,18,0]];for(let n=0;n<4;n++){await shot('e'+n,...E,60);await p.evaluate(()=>go(40))}
await p.evaluate(()=>go(300));await shot('e4',[-105,9,30],[-75,1,0],60);await shot('e5',[-90,55,45],[-75,0,0],60);await p.evaluate(()=>go(60*25));await shot('e6',[-108,8,28],[-78,1,0],60);await p.evaluate(()=>go(60*30));await shot('e7',[-108,8,28],[-78,1,0],60);
await p.evaluate(()=>__game.render());await p.screenshot({path:OUT+'e8.png'});
