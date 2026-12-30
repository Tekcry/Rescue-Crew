// One sheet of labelled frames: node handover/tools/anim-audit-worst.js out.png "frame.png|Title|what is wrong" ...
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
(async () => {
  const [out, ...items] = process.argv.slice(2), cells = items.map((s, i) => { const [f, t, w] = s.split('|'); return `<div class=c><img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}"><div class=t>${i + 1}. ${t}</div><div class=w>${w}</div></div>`; }).join('');
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2400, height: 800 } });
  await p.setContent(`<style>body{margin:0;background:#111;font:600 22px Arial;color:#fff}.g{display:flex;flex-wrap:wrap;width:2400px}.c{width:800px;position:relative}.c img{width:800px;display:block}.t{position:absolute;left:0;top:0;background:#000c;padding:6px 10px}.w{background:#222;font:400 19px Arial;padding:8px 10px;min-height:48px}h1{font:700 26px Arial;margin:0;padding:10px}</style><h1>Rescue Crew v0.5.15 - the five worst animations, one frame each</h1><div class=g>${cells}</div>`);
  await p.locator('body').screenshot({ path: path.resolve(out) }); await b.close(); console.log('wrote', out);
})();
