// Pictures of the fire's own clock: one room that is still clear late on, seen before the smoke starts to get in, half way and at the end.
// node handover/tools/late-pics.js "$(pwd -W)" [squall|storm|monster]   writes handover/pictures/late/*.png. Nobody goes in: the crew stands in the street, as in test/late.js
const R = process.argv[2], W = process.argv[3] || 'storm', ONLY = process.argv[4] /* street: only the view from the street */, D = __dirname + '/../pictures/late/', { chromium } = require('playwright');
(async () => {
  require('fs').mkdirSync(D, { recursive: true }); const b = await chromium.launch({ args: require(__dirname + '/flags.js') }), c = await b.newContext({ viewport: { width: 1100, height: 700 } }), p = await c.newPage();
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.text().startsWith('#') && console.log(m.text()));
  await p.addInitScript(opt => { localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true, ...opt })); let T = 0; performance.now = () => T; globalThis.tickT = ms => { T += ms; }; globalThis.P = [{ index: 0, id: 'Xbox', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }]; navigator.getGamepads = () => P; }, { mission: 'fire', weather: W, time: 'day' });
  await p.goto('file://' + R + '/index.html'); await p.waitForFunction('globalThis.__game');
  await p.evaluate(() => {
    requestAnimationFrame = () => 0; globalThis.G = __game; globalThis.S = () => G.sim; Crew.join('pad0', 'firefighter'); G.start();
    globalThis.go = n => { for (let i = 0; i < n; i++) { tickT(1000 / 60); G.controls(); Orders.update(); G.advance(1 / 60); } };
    globalThis.wait = t => { const s = S(); while (!s.over && s.t < t) s.step({ crew: s.crew.map(() => ({})) }); }; // the sim alone, with nobody touching a controller
    globalThis.look = (x, y, z, tx, ty, tz) => { const c = globalThis.CAM || (globalThis.CAM = new THREE.PerspectiveCamera(60, 1100 / 700, .05, 400)); c.layers.enable(1); c.position.set(x, y, z); c.lookAt(tx, ty, tz); c.updateMatrixWorld(); c.updateProjectionMatrix(); G.stage.shot(c, 0, 0, 1100, 700, null); };
    go(5);
    globalThis.stand = (x, y, z, tx, tz) => { const s = S(), i = G.stage.panes[0].lead, d = s.crew[i], a = Math.atan2(x - tx, z - tz), V = (x, y, z) => new THREE.Vector3(x, y, z); globalThis.HOME = globalThis.HOME || d.f.hip.clone(); d.place(V(x, y + d.std, z), V(-Math.sin(a), 0, -Math.cos(a))); for (const q of d.all) q.vx = q.vy = q.vz = 0; d.own.yaw = a; d.own.pitch = -.25; d.step = null; G.stage.aim[i] = { yaw: a, pitch: -.25 }; d.frame(); go(45); G.render(); }; // the player's own firefighter stands there and looks: what a player would see
  });
  const from = await p.evaluate(() => S().level.late[0]), long = await p.evaluate(() => S().level.late[1]);
  // somebody in a room that is still clear just before it starts: hiding if there is one
  const who = await p.evaluate(t => { wait(t); const s = S(), T = s.tower, at = d => T.zoneAt(d.f.hip.x, d.f.hip.y, d.f.hip.z), live = s.people.filter(d => d.state !== 'lost' && d.state !== 'safe' && (d.zone = at(d) || d.zone)); console.log('#' + s.people.map(d => `${d.name}/${d.plight}/${d.state}/${d.zone ? d.zone.name + ' S' + d.zone.S.toFixed(2) : '?'}`).join(' ')); const d = live.filter(d => d.zone.room && !d.shut).sort((a, b) => a.zone.S - b.zone.S)[0] || live.sort((a, b) => a.zone.S - b.zone.S)[0]; /* in a room of their own, and the clearest there is */ globalThis.WHO = d; return d ? `#${d.name} ${d.plight} in ${d.zone.name} floor ${d.zone.k} smoke ${d.zone.S.toFixed(2)} life ${d.life.toFixed(2)}` : null; }, from - 15);
  console.log(W, 'starts', from, 'fills in', long, who); if (!who) { await b.close(); return; }
  for (const [n, t] of [['1_before', from - 10], ['2_half', from + long * .5], ['3_full', from + long]]) {
    console.log(n, await p.evaluate(([t]) => { wait(t); const s = S(), d = WHO, T = s.tower, h = d.f.hip, z = d.zone, door = z.ports.find(q => q.kind === 'door' && !q.open) || z.ports.find(q => q.kind === 'door') || z.ports[0], y = z.k * Fire.F, cells = []; for (let c = 0; c < T.zi.length; c++) if (T.zones[T.zi[c]] === z) cells.push(T.centre(c)); const far = cells.sort((a, b) => Math.hypot(b[0] - h.x, b[2] - h.z) - Math.hypot(a[0] - h.x, a[2] - h.z))[0], mx = cells.reduce((n, q) => n + q[0], 0) / cells.length, mz = cells.reduce((n, q) => n + q[2], 0) / cells.length, L = Math.hypot(door.x - mx, door.z - mz) || 1; globalThis.VIEW = { h: [h.x, h.y, h.z], far: [far[0], y, far[2]], door: [door.x, y, door.z], out: [door.x + (door.x - mx) / L * 2, y, door.z + (door.z - mz) / L * 2] }; return `t ${s.t.toFixed(0)} late ${T.late.toFixed(2)} room smoke ${z.S.toFixed(2)} ${d.name} ${d.state} life ${d.life.toFixed(2)} head ${d.p.hd.x.toFixed(1)},${d.p.hd.y.toFixed(1)},${d.p.hd.z.toFixed(1)} ${T.zoneAt(d.p.hd.x, d.p.hd.y, d.p.hd.z) ? 'in a room' : 'outside every room'} over ${s.over || '-'}`; }, [t]));
    for (const m of ONLY ? [ONLY] : ['room', 'door', 'street']) {
      await p.evaluate(m => { const v = VIEW; if (m === 'room') stand(...v.far, v.h[0], v.h[2]); else if (m === 'door') stand(...v.out, v.door[0], v.door[2]); else { if (globalThis.HOME) stand(HOME.x, 0, HOME.z, 0, 0); go(360); /* six seconds, for what comes out of the windows to rise */ look(24, 10, 27, 0, 8, 0); } }, m); await p.waitForTimeout(250); await p.screenshot({ path: D + W + '_' + n + '_' + m + '.png' });
    }
  }
  await b.close();
})();
