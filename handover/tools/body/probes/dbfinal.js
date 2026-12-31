const fs=require('fs');const f=process.argv[2]+'/js/storm/seats.js';let s=fs.readFileSync(f,'utf8');const rep=(a,b)=>{if(s.split(a).length!==2)throw new Error('not once: '+a.slice(0,60));s=s.replace(a,b);};
rep("const going = m || stood, knee","const g0 = !!(d.D.back && !d.bay && m), /* body release 1: gated arm path, card 2 rework replaces this. The approved body's shoulders sit 5 cm lower, and going out from the middle seat its arms went into the arms of whoever sits either side: the hook elbow swings out less and the other hand goes down on the sill 5 cm nearer to them. Nobody else, and no old body, is touched */ going = m || stood, knee");
rep("hs * (z0 + (.8 - z0) * out -","hs * (z0 + ((g0 ? .5 : .8) - z0) * out -");
rep("sill.z + sd * .455 * k);","sill.z + sd * (g0 ? .4 : .455) * k);");
fs.writeFileSync(f,s);
