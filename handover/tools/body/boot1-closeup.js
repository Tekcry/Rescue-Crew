// The boot 1 close-up sheet: node handover/tools/body/boot1-closeup.js [MAIN_TREE] [OUT.png] [tile px] [only: pilot,crew,casualty,fire,kid or all] [views: 0,1,2,3 = front,side,back,sole]   (from the repository's root; needs playwright)
// One PNG: five people (pilot, crewman, casualty, firefighter, kid), each boot from the front, the side, the back and underneath, today's boot beside boot 1.
// "Today" is drawn by the game page of MAIN_TREE (a checkout of main, only read: its index.html is opened, nothing is written there); boot 1 by this tree's page.
// Both are the game's own Doll, Figure, paint and outline (foot.js stands them on a flat deck). The game is not started and nothing of it is changed. One browser, one page at a time.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), root = path.join(__dirname, '..', '..', '..');
const MAIN = process.argv[2] || 'C:/Users/Micha/RescueCrew/rc-grip-rc', OUT = process.argv[3] || path.join(root, 'handover', 'pictures', 'boot-1', 'boot-1-closeup.png'), TILE = +process.argv[4] || 340, only = process.argv[5] && process.argv[5] !== 'all' ? process.argv[5].split(',') : null, views = process.argv[6] ? process.argv[6].split(',').map(Number) : null;
(async () => { const b = await chromium.launch({ args: require(path.join(root, 'handover', 'tools', 'flags.js')) });
  const page = async tree => { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(600000); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
    await p.addInitScript(() => localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off' }))); await p.goto('file:///' + tree.replace(/\\/g, '/') + '/index.html'); await p.waitForFunction('globalThis.__game && globalThis.Art && globalThis.Rescue');
    for (const f of ['handover/tools/hand/props.js', 'handover/tools/hand/rest.js', 'handover/tools/hand/sheet.js', 'handover/tools/body/foot.js', 'handover/tools/body/boot1-closeup-page.js']) await p.addScriptTag({ path: path.join(root, f) }); /* the tools are always this tree's; only the game under them differs */ return p; };
  try { let p = await page(MAIN); const today = await p.evaluate(([t, o, v]) => BootClose.shoot(t, o, v), [TILE, only, views]); await p.close();
    p = await page(root); const url = await p.evaluate(([u, t, o, v]) => BootClose.sheet(u, t, o, v), [today, TILE, only, views]);
    fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log(OUT);
  } finally { await b.close(); } })();
